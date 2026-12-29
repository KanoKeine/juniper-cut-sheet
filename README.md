# Juniper Cut Sheet

[Open the shot list](https://kanokeine.github.io/juniper-cut-sheet/#en) · [Download the single HTML file](https://github.com/KanoKeine/juniper-cut-sheet/releases/download/v1.0.0/Juniper-Cut-Sheet-1.0.html) · [Full kit](https://github.com/KanoKeine/juniper-cut-sheet/releases/tag/v1.0.0) · [中文指南](GUIDE-ZH.md)

Mark the first frame of each shot in a local video. Pick a still, write a review note and print a contact sheet. Save the frame ranges as CSV or open the JSON sheet in Blender to create timeline markers. The browser app works by itself and includes a 22-second practice film.

[![Juniper Station, a metro train arriving under the platform clock and seven shot stills](art/juniper.jpg)](https://kanokeine.github.io/juniper-cut-sheet/#en)

## Try one cut

1. Open the demo. Select **Doors open** and step back one frame. Frame 176 shows the end of the platform view. Frame 177 shows the door beginning to move.
2. Go to frame 200. Press **C** or select **Mark cut**. A new shot now runs from frame 200 to 238. Give it a name and choose **Use frame as still** when the image settles.
3. Change **First frame** to 201. The previous shot extends to 200. Use the arrow keys to check the join. Select **Loop shot** to watch the timing in motion.
4. Use **Print** for a contact sheet, **Export CSV** for review or **Save sheet** for a project file. Reopen the JSON file and tick the sample video option to continue with the same film.

The arrow keys step one frame. Shift plus an arrow steps ten. Space toggles playback when focus is outside form controls. Ctrl or Cmd + Z undoes a change. Add Shift to redo.

## Your own footage

Open a local constant-rate video in a modern desktop browser. A single video track in an ordinary H.264 MP4 is a good starting point. The preview is muted. No transcode, codec installation or account is needed. Browser codec support varies.

- The app inspects MP4 sample times, including presentation order where present. Detected variable timing, fragmented files, multiple video tracks, conflicting durations and unsupported rates are rejected. Some files cannot be classified. Only use manual entry if you know the export has a constant rate. Its count is estimated from duration.
- Supported rates are 12, 15, 24, 25, 30, 48, 50, 60, 120, 24000/1001, 30000/1001 and 60000/1001 fps. Timecodes start at zero and use non-drop counting. A 29.97 fps source therefore counts 30 labels per nominal second. Computed seconds use the actual fraction.
- First and last scene frames are inclusive. CSV `out_exclusive` and `out_ndf_exclusive` refer to the position immediately after the last frame. At 24 fps the sample's 528 frames occupy exactly 22 seconds.
- The pencil button edits the sequence title and starting frame. Maximum scene frame is 1,048,574. Up to 1,200 shots are supported. A cut can never cross a neighbouring cut.
- Browser previews, seeking and loop boundaries depend on the decoder. Confirm final edits in the source timeline. The tool records editorial decisions and leaves the source media untouched.

Local video, captured stills and notes stay in the tab until you export. There is no autosave or telemetry. The hosted app loads its own assets, including the sample video. For an offline session, download the HTML file and open it from disk.

**Keep the JSON.** A sheet contains labels, notes and frame data. Stills and the video are excluded. Up to 120 chosen images stay in memory for printing and leave with the tab or project. They follow their frame across changes. Stills have a separate clear control. Undo affects cuts and text, excluding stills. Reopen a saved sheet and attach the same source to resume. Matching numbers cannot verify file identity. Review titles, notes and printed frames before sharing. The CSV adds an apostrophe before formula-like text.

## Blender companion

The optional [single-file add-on](blender/juniper_markers.py) was tested in Blender 4.5 LTS. Use **Install from Disk** in the add-ons preferences, select `juniper_markers.py` from the extracted kit and enable Juniper Cut Sheet.

1. Work in a copy. For the practice film, set the scene to frames **1 through 528** and **24 fps**.
2. Use **File → Import → Juniper Cut Sheet (.json)** with [the example sheet](examples/Juniper.json) or a saved project. The add-on checks the whole range and rate first. It adds timeline markers with a `[JCS] ` prefix. Existing markers, camera assignments, keyframes and render settings are left alone. A second import into a scene containing these markers is declined.
3. Move the markers in Blender. Export via **File → Export → Juniper Cut Sheet (.json)** to a **new filename**. The default prefix selects Juniper markers. To export existing markers, choose a case-sensitive prefix such as `Shot ` including the trailing space. Include one match on the first frame, with no duplicate positions or matches outside the scene.
4. Open the export in Juniper. Blender marker labels are shortened to 63 UTF-8 bytes, including the numeric prefix. Export uses the scene name and has blank notes. Keep the original project for full labels, titles and review notes.

## Sample and model

The seven shots show one station stop on a fictional railway. The camera cuts from the platform to the boarding view at frame 177, then moves inside at frame 239. The shot starting at frame 300 looks out through the closing doors.

KanoFormLab made the sample with **Larkspan Metro Studio 1.1**. The optional commercial scene is available from the creator on [BlendSwap](https://blendswap.com/blend/37777) and [RenderHub](https://www.renderhub.com/kanoformlab/larkspan-animated-subway-train-and-modular-metro-station). Check each listing for its current price and terms.

The separate asset kit contains the animated Blender scene, a station and train in GLB and USDZ, 24 modular GLB pieces and a sign editor. The shot list needs none of those files. The practice film is a render made for this demonstration. The commercial kit supplies scene assets for rendering and editing.

## Files and development

The complete ZIP includes `index.html` with its `src/demo` folder. Keep those together. Open the standalone HTML release instead if you want a single file. The source tree builds without installing packages using Node.js 22.

```sh
node build.cjs
node --test test/*.cjs
```

The build writes `docs/index.html` with relative assets and `dist/Juniper-Cut-Sheet-1.0.html` with embedded assets. The [file format](FORMAT.md) uses integer frame offsets.

The code and text are available under the [MIT license](LICENSE). Separate [media terms](MEDIA.md) cover the film and stills. AI tools were used extensively for development, 3D modeling scripts, animation, rendering setup and documentation.
