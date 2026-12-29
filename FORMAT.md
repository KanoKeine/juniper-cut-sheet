# Juniper JSON v1

A UTF-8 JSON document no larger than 4 MiB. The portable fields are shown below. Import ignores additional keys. They are discarded on save.

```json
{
  "format": "juniper-cut-sheet/1",
  "title": "A two-shot cut",
  "fps": "24000/1001",
  "origin": 1001,
  "frames": 48,
  "cuts": [
    {"at": 0, "name": "Wide", "note": "Wait for the light."},
    {"at": 26, "name": "Detail", "note": ""}
  ]
}
```

`at` is a zero-based offset from the movie start. For the first shot, the scene frame is 1001. Its inclusive final frame is 1026. The second shot covers frames 1027 through 1048. Offsets are independent of the scene origin.

| Field | Rule |
| --- | --- |
| `format` | Exactly `juniper-cut-sheet/1` |
| `title` | Single line, nonempty, up to 100 UTF-16 code units |
| `fps` | String, one of `12`, `15`, `24`, `25`, `30`, `48`, `50`, `60`, `120`, `24000/1001`, `30000/1001` or `60000/1001` |
| `origin` | Non-negative integer |
| `frames` | Positive integer. `origin + frames − 1 ≤ 1048574` |
| `cuts` | 1 to 1,200 shots in increasing order, first offset zero |
| `at` | Integer from 0 to `frames − 1` |
| `name` | Single line, 0 to 80 UTF-16 code units |
| `note` | Up to 360 UTF-16 code units. Line breaks allowed |

Use plain integer literals for frame values. Text is trimmed on import. Prefer LF for line endings. Tabs in single-line fields and most control characters are rejected.

CSV uses UTF-8 with BOM, comma delimiters and double-quoted fields. Two scene boundaries are inclusive. The separate exclusive boundary is one frame after the inclusive last frame. Timecodes use nominal non-drop labels relative to offset zero. At 120 fps the final field has three digits. Duration uses the rational rate and is rounded to six decimal places. CSV can contain embedded newlines. Use a CSV reader. JSON is the editable interchange format.
