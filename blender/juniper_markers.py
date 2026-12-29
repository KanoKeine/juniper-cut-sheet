# SPDX-License-Identifier: MIT
"""Optional Blender add-on for Juniper Cut Sheet. Handles data only."""

bl_info = {
    "name": "Juniper Cut Sheet",
    "version": (1, 0, 0),
    "blender": (4, 5, 0),
    "location": "File > Import / Export",
    "description": "Import or export shot starts as named timeline markers",
    "category": "Import-Export",
}

import json
import math
from pathlib import Path
import re

import bpy
from bpy.props import StringProperty
from bpy_extras.io_utils import ImportHelper, ExportHelper

FORMAT = "juniper-cut-sheet/1"
TAG = "[JCS] "
LARGEST = 1048574
RATE = {str(f): f for f in (12, 15, 24, 25, 30, 48, 50, 60, 120)}
RATE.update({f"{n}/1001": n / 1001 for n in (24000, 30000, 60000)})
BAD = re.compile(r"[\x00-\x08\x0b-\x1f\x7f\u202a-\u202e\u2066-\u2069]")


def require(cond, message):
    if not cond:
        raise ValueError(message)


def text_field(value, limit, multiline=False):
    require(isinstance(value, str), "Missing text in cut sheet")
    value = value.replace("\r\n", "\n").replace("\r", "\n")
    require(len(value.encode("utf-16-le")) <= 2 * limit and not BAD.search(value),
            "Text is too long or contains control characters")
    value = value.strip()
    require(multiline or ("\n" not in value and "\t" not in value), "Check shot title")
    return value


def scene_rate(scene):
    r = scene.render.fps / scene.render.fps_base
    for code, target in RATE.items():
        if math.isclose(r, target, rel_tol=1e-6):
            return code
    raise ValueError("Unsupported scene frame rate")


def validate(data):
    require(isinstance(data, dict) and data.get("format") == FORMAT, "Expected Juniper JSON v1")
    fps, start, count = (data.get(k) for k in ("fps", "origin", "frames"))
    require(isinstance(fps, str) and fps in RATE, "Unsupported sheet frame rate")
    require(type(start) is int and type(count) is int and start >= 0 and count > 0 and
            start + count - 1 <= LARGEST, "Invalid scene range")
    title = text_field(data.get("title"), 100)
    require(title, "Missing title")
    cuts = data.get("cuts")
    require(isinstance(cuts, list) and 1 <= len(cuts) <= 1200, "Expected 1 to 1200 shots")
    result = []
    last = -1
    for c in cuts:
        require(isinstance(c, dict), "Invalid shot")
        at = c.get("at")
        require(type(at) is int and last < at < count and (last >= 0 or at == 0),
                "Shot offsets must start at zero, increase and stay inside the scene")
        last = at
        result.append(dict(at=at, name=text_field(c.get("name"), 80),
                           note=text_field(c.get("note"), 360, True)))
    return dict(format=FORMAT, title=title, fps=fps, origin=start, frames=count, cuts=result)


def read_sheet(path):
    with Path(path).open("rb") as f:
        raw = f.read(4 * 1024 * 1024 + 1)
    require(len(raw) <= 4 * 1024 * 1024, "Sheet is over 4 MiB")
    return validate(json.loads(raw.decode("utf-8-sig")))


def marker_name(index, name):
    label = f"{TAG}{index:04d} {name}".rstrip()
    return label.encode("utf-8")[:63].decode("utf-8", errors="ignore").rstrip()


def import_sheet(scene, path):
    """Add JCS timeline markers after preflight. Leave existing markers alone."""
    data = read_sheet(path)
    start = data["origin"]
    end = start + data["frames"] - 1
    require(scene.frame_start == start and scene.frame_end == end,
            f"Set scene frames to {start} through {end} before import")
    require(scene_rate(scene) == data["fps"], "Check that scene and sheet frame rates match")
    markers = scene.timeline_markers
    require(not any(m.name.startswith(TAG) for m in markers),
            "Scene already has [JCS] markers. Inspect them or import in a clean copy")
    plan = [(marker_name(i, c["name"]), start + c["at"])
            for i, c in enumerate(data["cuts"], start=1)]
    created = []
    try:
        for name, frame in plan:
            m = markers.new(name, frame=frame)
            created.append(m)
            require(m.frame == frame and m.name == name, "Blender changed a marker during import")
    except Exception:
        for m in reversed(created):
            markers.remove(m)
        raise
    return len(created)


def from_markers(scene, prefix=TAG):
    """Select scene markers by a nonempty, case-sensitive prefix."""
    require(isinstance(prefix, str) and prefix.strip(), "Choose a nonempty marker prefix")
    start, end = scene.frame_start, scene.frame_end
    marks = sorted((m.frame, m.name) for m in scene.timeline_markers if m.name.startswith(prefix))
    require(marks and marks[0][0] == start, "Include a matching marker at the first scene frame")
    require(marks[-1][0] <= end, "Matching marker outside the scene")
    cuts = []
    for frame, name in marks:
        if prefix == TAG:
            name = re.sub(r"^\[JCS\] \d{4}(?: |$)", "", name)
        cuts.append(dict(at=frame-start, name=name, note=""))
    return validate(dict(format=FORMAT, title=scene.name, fps=scene_rate(scene),
                         origin=start, frames=end-start+1, cuts=cuts))


def export_sheet(scene, path, prefix=TAG):
    """Write a new file. Markers do not carry review notes or full-length titles."""
    data = from_markers(scene, prefix)
    path = Path(path)
    require(path.suffix.lower() == ".json", "Use a .json filename")
    raw = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
    with path.open("x", encoding="utf-8", newline="\n") as out:
        out.write(raw)
    return len(data["cuts"])


class JUNIPER_OT_import(bpy.types.Operator, ImportHelper):
    bl_idname = "import_scene.juniper_markers"
    bl_label = "Import Juniper Markers"
    bl_options = {"UNDO"}
    filename_ext = ".json"
    filter_glob: StringProperty(default="*.json", options={"HIDDEN"})

    def execute(self, context):
        try:
            n = import_sheet(context.scene, self.filepath)
        except (ValueError, OSError, RuntimeError, RecursionError) as exc:
            self.report({"ERROR"}, str(exc))
            return {"CANCELLED"}
        self.report({"INFO"}, f"Added {n} [JCS] timeline markers")
        return {"FINISHED"}


class JUNIPER_OT_export(bpy.types.Operator, ExportHelper):
    bl_idname = "export_scene.juniper_markers"
    bl_label = "Export Juniper Markers"
    filename_ext = ".json"
    filter_glob: StringProperty(default="*.json", options={"HIDDEN"})
    prefix: StringProperty(name="Marker prefix", default=TAG,
                           description="Case-sensitive prefix including any space")

    def execute(self, context):
        try:
            n = export_sheet(context.scene, self.filepath, self.prefix)
        except (ValueError, OSError, RuntimeError, RecursionError) as exc:
            self.report({"ERROR"}, str(exc))
            return {"CANCELLED"}
        self.report({"INFO"}, f"Exported {n} shot starts")
        return {"FINISHED"}


def import_menu(self, context):
    self.layout.operator(JUNIPER_OT_import.bl_idname, text="Juniper Cut Sheet (.json)")


def export_menu(self, context):
    self.layout.operator(JUNIPER_OT_export.bl_idname, text="Juniper Cut Sheet (.json)")


def register():
    bpy.utils.register_class(JUNIPER_OT_import)
    bpy.utils.register_class(JUNIPER_OT_export)
    bpy.types.TOPBAR_MT_file_import.append(import_menu)
    bpy.types.TOPBAR_MT_file_export.append(export_menu)


def unregister():
    bpy.types.TOPBAR_MT_file_export.remove(export_menu)
    bpy.types.TOPBAR_MT_file_import.remove(import_menu)
    bpy.utils.unregister_class(JUNIPER_OT_export)
    bpy.utils.unregister_class(JUNIPER_OT_import)


if __name__ == "__main__":
    register()
