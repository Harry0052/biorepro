# Security

BioRepro has two execution paths.

The browser page only reads the pinned CSV already in this repository. It does not upload a script or a data file. A hash mismatch stops the rebuild before any comparison is shown.

The command-line harness runs one reviewed R script.

- `podman` runs it in a rootless container: `network=none`, a non-zero uid, read-only inputs, dropped capabilities, and timeout, memory, and output-size caps. A hash miss, a symlink, a path that leaves the fixture, or an isolation setting other than non-root and `network=none` stops the run before a worker is created.
- `host` runs the same script with `Rscript` on the machine. It enforces the timeout and the output-size cap. It does not create a network namespace, a user namespace, or a memory cgroup. The evidence packet says so. Use it to check the numbers. Use Podman when you need the container boundary.
- `auto` selects Podman when the reviewed image is present, and host `Rscript` otherwise.

A manifest that requests any network other than `none`, or that asks to run as root, is rejected before either engine starts. That check is on the manifest. It does not by itself disable the host’s network stack.

## Reporting

Report a vulnerability through GitHub private vulnerability reporting:

https://github.com/Harry0052/biorepro/security/advisories/new

Please include the version or commit, the command you ran, the engine, and the evidence category. Do not include patient data, credentials, or a live exploit against a system you do not own.

## Supported use

Run the worker only on fixtures you are allowed to execute. The synthetic fixture in this repository is the supported command-line demo. Agreement with an oracle, or with an NCHS workbook cell, is not a statement about a clinical study.
