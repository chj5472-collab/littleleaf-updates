#!/usr/bin/env python3
"""Patch an isolated assembled game. No args only validates anchors.
The scene and illustration module events/passage-story.js is supplied separately.
Run --json to emit a path -> [old,new][] map to use for integration.
"""
import argparse
import json
import os
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
REFERENCE = (HERE.parent / "game").resolve()
EDITS = {
    "events/finale.js": [
        ["window.LeafGroves?.install(maps,ids,renderer);","window.LeafGroves?.install(maps,ids,renderer);\n  window.LeafPassage?.install(maps,ids,renderer,artFor);"],
        ["if(!s||!stage||map.finale.grove)return;","if(window.LeafPassage?.enter(map))return;\n  if(!s||!stage||map.finale.grove)return;"],
        ["if(now().finale?.grove)return","const through=window.LeafPassage?.nextStop(map);if(through)return through;\n  if(now().finale?.grove)return"],
        ["if(window.LeafGroves?.portal())return true;","if(window.LeafGroves?.portal())return true;\n  if(window.LeafPassage?.portal())return true;"],
        ["if(s===2)return window.LeafEpisodes?.title(c,a)","if(s===2)return window.LeafPassage?.hint(c)||window.LeafEpisodes?.title(c,a)"],
        ["reward:{xp:reward(c),coins:600+200*c,items:[]}","reward:{xp:reward(c),coins:600+200*c,items:[]},...window.LeafPassage?.log(c)"],
        ["msg(rows[c].places[dest(c,a)]+' · '+stepHint(c,a))","msg((window.LeafPassage?.log(c)?.region||rows[c].places[dest(c,a)])+' · '+stepHint(c,a))"],
        ["function killed(m){","function killed(m){\n  if(m.passage)return window.LeafPassage?.killed(m);"],
        ["if(!now().finale||!current())return;","if(!now().finale||!current())return;\n  if(now().finale.passage)return window.LeafPassage?.tick(dt,play);"],
        ["function absorb(m,amount){","function absorb(m,amount){\n  if(m.passage)return window.LeafPassage?.absorb(m,amount)??amount;"],
        ["function strike(m,dt){","function strike(m,dt){\n  if(m.passage)return window.LeafPassage?.strike(m,dt)||false;"],
        ["if(m.warn){\n   ctx.save();const w=m.warn;","if(m.warn&&!m.passage){\n   ctx.save();const w=m.warn;"],
        ["if(window.LeafGroves?.draw(ctx,time))return;","if(window.LeafGroves?.draw(ctx,time))return;\n  if(f.passage)return window.LeafPassage?.draw(ctx,time);"],
        ["drawTravelPortal(e.x,MAPS[Story.ids[e.to]].name","drawTravelPortal(e.x,window.LeafPassage?.gateName(e)||MAPS[Story.ids[e.to]].name"],
        ["if(window.LeafGroves?.talk())return true;","if(window.LeafGroves?.talk())return true;\n  if(window.LeafPassage?.talk(play))return true;"],
        ["void play([dialogue(briefing.join('|'))],()=>{","const passage=window.LeafPassage?.scene(c,'brief');\n    void play([dialogue(briefing.join('|')),...passage?.steps||[]],()=>{"],
        ["a.patrols=true;next(s,c,a);\n    });","if(passage)a.passage=window.LeafPassage.fresh();\n     a.patrols=true;next(s,c,a);\n    }).finally(()=>passage?.leave());"],
        ["void play([dialogue(r.report),","const passage=window.LeafPassage?.scene(c,'report');\n    void play([dialogue(r.report),...passage?.steps||[],"],
        ["},final);\n   }else msg(a.step===6?","},final).finally(()=>passage?.leave());\n   }else msg(a.step===6?"]
    ],
    "gear/world-data.js": [
        ["if(f.grove){","if(f.passage){\n      const next='finale_'+f.chapter+'_2',prev='finale_'+f.chapter+'_1';\n      if(keys.has(prev))road.push([prev,node.id]);\n      if(keys.has(next))road.push([node.id,next]);\n      Object.assign(node,{x:330,y:367,kind:'peak'});\n      continue;\n     }\n     if(f.grove){"]
    ],
    "index.html": [
        ["<script src=\"events/finale.js\"></script>","<script src=\"events/passage-story.js\"></script><script src=\"events/passage.js\"></script><script src=\"events/finale.js\"></script>"]
    ]
}


def render(path, pairs):
    source = path.read_text(encoding="utf-8")
    for old, new in pairs:
        if source.count(new) == 1:
            continue
        if source.count(old) != 1:
            raise ValueError(f"{path}: expected a single anchor {old[:60]!r}")
        source = source.replace(old, new, 1)
    return source


def atomic(path, text):
    # Copies may still share hardlinks with user data. Never truncate a file.
    fd, name = tempfile.mkstemp(prefix=".passage-", dir=path.parent)
    try:
        with os.fdopen(fd, "w", encoding="utf-8", newline="\n") as temp:
            temp.write(text)
        os.chmod(name, 0o644)
        os.replace(name, path)
    finally:
        Path(name).unlink(missing_ok=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("dist", type=Path, nargs="?")
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args()
    if args.json:
        print(json.dumps(EDITS, ensure_ascii=False))
        return
    root = args.dist.resolve() if args.dist else REFERENCE
    if args.dist and (root == REFERENCE or REFERENCE in root.parents or
                      "review-current" in root.parts or "story-dev" in root.parts):
        parser.error("Provide an isolated assembled game copy, never a source tree.")
    prepared = {}
    for name, pairs in EDITS.items():
        path = root / name
        if root not in path.parent.resolve().parents and path.parent.resolve() != root:
            parser.error(f"Outside destination tree: {name}")
        prepared[path] = render(path, pairs)
    prepared[root / "events/passage.js"] = (HERE / "passage.js").read_text(encoding="utf-8")
    if args.dist:
        for path, content in prepared.items():
            atomic(path, content)
    print("Patched" if args.dist else "Verified", root)


if __name__ == "__main__":
    main()
