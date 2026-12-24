# VisualCueBench

[Project page](https://1117boyangwang.github.io/cuebench/) · [Paired videos](https://1117boyangwang.github.io/cuebench/#overview) · [Task gallery](https://1117boyangwang.github.io/cuebench/#dataset) · [Explorer](https://1117boyangwang.github.io/cuebench/explore.html)

VisualCueBench explores how visual cues guide robotic manipulation. The homepage pairs recordings from the same scene with identical instructions and different visual targets. It also includes a task gallery, a guide to the nine task families and a sortable coverage table. The site offers English and Chinese interfaces.

## Release notes

The public site uses the December 19, 2026 snapshot. The homepage and its 84 preview frames use only the Nov 13 Completed v2 review, identified by `accepted-complete-20261113-v2`. Each preview frame comes directly from the main camera of the corresponding recording.

| Split | Scenes | Conditions | With main camera | With wrist camera |
| --- | ---: | ---: | ---: | ---: |
| Training | 900 | 2,716 | 1,321 | 1,321 |
| Evaluation | 900 | 2,730 | 365 | 35 |
| Total | 1,800 | 5,446 | 1,686 | 1,356 |

The Explorer defaults to successful conditions with video, covering 594 scenes and 1,679 conditions. F05 and F07 have no recordings in this review. Seven recordings from F08 await quality review. Ten pairs of goals in F10 share the same main-camera footage, leaving 1,676 distinct main-camera videos. Evaluation clips show expert demonstrations.

The Explorer loads one review manifest at a time. A condition without a video stays empty, even if another review has footage for the same scene and goal. Use **Copy record link** to share the exact review and record. Select **Distribution** for category counts, examples and CSV export.

## Site

GitHub Pages serves the static site from `docs/`. MP4 files are requested from read-only storage by SHA-256. The site contains no model-evaluation service or writable review API. The layout draws on [RoboValue](https://robovalue-benchmark.github.io/). Google Sans Flex is distributed under the [SIL Open Font License](docs/fonts/OFL.txt).
