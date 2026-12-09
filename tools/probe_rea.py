"""Probe REA MCP server — credit: OhMyOmop

List tool + jalankan analisis, simpan Evidence ke probe_out/.
"""
import argparse
import asyncio
import json
import os
import sys

def find_rea_entry():
    """Cari scripts/rea.mjs di cache paket node (tanpa path user hardcode)."""
    import glob
    roots = []
    for env in ("npm_config_cache", "LOCALAPPDATA", "APPDATA", "HOME", "USERPROFILE"):
        v = os.environ.get(env)
        if v:
            roots.append(os.path.join(v, "npm-cache"))
            roots.append(os.path.join(v))
    roots.append(os.path.expanduser("~"))
    pats = []
    for r in roots:
        pats.append(os.path.join(r, "**", "node_modules", "rea-agents",
                                 "scripts", "rea.mjs"))
    hits = []
    for p in pats:
        hits += glob.glob(p, recursive=True)
    if not hits:
        raise SystemExit("rea-agents tidak ditemukan di cache; jalankan: "
                         "npx -y rea-agents <cmd>")
    # pilih versi tertinggi
    def ver(h):
        try:
            pkg = os.path.join(os.path.dirname(os.path.dirname(h)), "package.json")
            return tuple(int(x) for x in json.load(open(pkg))["version"].split("."))
        except Exception:
            return (0,)
    return sorted(set(hits), key=ver)[-1]


REA_ENTRY = None
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "probe_out")


def env_clean():
    return {k: v for k, v in os.environ.items()
            if not k.upper().startswith(("AWS_", "OPENAI_", "ANTHROPIC_"))}


async def main():
    from mcp import ClientSession, StdioServerParameters
    from mcp.client.stdio import stdio_client

    os.makedirs(OUT, exist_ok=True)
    ap = argparse.ArgumentParser()
    ap.add_argument("--tools", action="store_true")
    ap.add_argument("--zip", default="")
    ap.add_argument("--js", default="")
    ap.add_argument("--pyc", default="")
    ap.add_argument("--json", default="")
    a = ap.parse_args()

    entry = REA_ENTRY or find_rea_entry()
    params = StdioServerParameters(command="node", args=[entry, "mcp"],
                                   env=env_clean())
    async with stdio_client(params) as (r, w):
        async with ClientSession(r, w) as sess:
            init = await sess.initialize()
            si = getattr(init, "server_info", None) or getattr(init, "serverInfo")
            print("server  :", si.name, si.version)
            print("protocol:", init.protocol_version)
            tools = await sess.list_tools()
            names = [t.name for t in tools.tools]
            print("tools   :", len(names))
            if a.tools:
                for t in tools.tools:
                    d = (t.description or "").replace("\n", " ")[:70]
                    print("  - %-38s %s" % (t.name, d))
                return

            if a.zip:
                res = await sess.call_tool("inspect_artifact", {"path": a.zip})
                dump(res, "zip")
            if a.js:
                res = await sess.call_tool("analyze_javascript_application",
                                           {"path": a.js, "detail": "summary"})
                dump(res, "js")
            if a.pyc:
                res = await sess.call_tool("inspect_python_pyc", {"path": a.pyc})
                dump(res, "pyc")
            if a.json:
                res = await sess.call_tool("inspect_json_artifact", {"path": a.json})
                dump(res, "json")


def dump(res, tag):
    txt = "\n".join(getattr(c, "text", "") for c in (res.content or []))
    path = os.path.join(OUT, tag + ".json")
    with open(path, "w", encoding="utf-8") as f:
        f.write(txt)
    print("\n== %s == (%d B) -> %s" % (tag.upper(), len(txt), path))
    try:
        j = json.loads(txt)
        norm = (j.get("normalized_result") or {})
        print("  kind   :", norm.get("kind"))
        print("  evidence:", (j.get("summary") or {}).get("evidence_id"))
        for k in ("graph", "coverage", "limitations", "findings", "session"):
            if k in norm:
                v = json.dumps(norm[k])[:300]
                print("  %-9s: %s" % (k, v))
        print("  head   :", txt[:400].replace("\n", " "))
    except Exception as e:
        print("  (bukan json:", e, ")", txt[:400])


if __name__ == "__main__":
    asyncio.run(asyncio.wait_for(main(), timeout=900))
