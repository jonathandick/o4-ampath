# Where these files came from

## The form files (`forms/files/`)

- **Source:** the public repository `AMPATH/openmrs-content-amrs` on GitHub, commit
  `136a9baebbf94391aa967f291618f8384c79c806`, folder
  `configuration/backend_configuration/ampathforms/`.
- **What is here:** all 125 `.json` files of that folder at that commit, each byte for byte as
  it is there. They are form definitions, not patient data. Nothing in them has been edited.
- **Licence:** no licence file was found in that repository at that commit. The files are
  included unchanged, with this note of their source.
- **How they are held equal:** `forms/files.sha256.json` records the SHA-256 of each file,
  computed from a fresh copy of the source at that commit. `./check guard` refuses a file that
  differs, is added or is missing.

To compare a file with its source yourself:

```sh
git clone https://github.com/AMPATH/openmrs-content-amrs.git amrs
git -C amrs checkout 136a9baebbf94391aa967f291618f8384c79c806
cmp "amrs/configuration/backend_configuration/ampathforms/poc triage encounter form v1.2.json" \
  "forms/files/poc triage encounter form v1.2.json"
```

## The map (`forms/forms.json`) and the corrections (`forms/corrections.json`)

Written for this distribution. The map names, for each form record on the test backend, the
file O4's forms engine draws for it. The corrections list is empty: no form file is corrected.

## The logo (`site/assets/ampath-logo.svg`)

- **Source:** the public repository `AMPATH/o3-amrs` on GitHub, commit
  `e31bdab2a24fd761570aa74d3905a1580dd4951f`, file `frontend/assets/ampath-logo.svg`,
  unchanged (SHA-256 `8fc25766a128b7ce6ce201743eda4bdc9612674c75ac4baa72d989215836b17a`).
- **Licence:** no licence file was found in that repository at that commit.
- It is AMPATH's mark. It is kept here and is not yet shown by the site.

## The module list (`site/ampath-spa-assemble-config.json`)

- **Source:** the same repository and commit, file `frontend/spa-assemble-config.json`,
  unchanged. `site/modules.json` is this distribution's own list, made from it.

No AMPATH server was contacted for any of this; both sources are public repositories on GitHub.
