# Third-party notices

Three files of the forms engine's seam and shell follow files of other projects closely. Each
project's licence allows that and asks for the credit below. This page carries copyright lines
exactly as those licences give them, and nothing else about any person.

## single-spa-react

`engine/packages/seam/src/parcel.ts` began as a copy of the `parcel` file of `single-spa-react`
and still follows it closely, its error text included. `single-spa-react` is under the MIT
licence; the text below is the licence file of version 6.0.2 as published on the npm registry:

```
The MIT License (MIT)

Copyright (c) 2015 Joel Denning

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

```

## The OpenMRS frontend framework

Two files follow files of the OpenMRS frontend framework (`openmrs-esm-core`, version 11.0.0 as
published on the npm registry), which its packages declare to be under the Mozilla Public License,
version 2.0:

- `engine/packages/seam/src/render.tsx` follows `@openmrs/esm-extensions`, `dist/render.js`.
- `engine/packages/shell/src/pages/error-page.ts` follows the error page of `@openmrs/esm-app-shell`.

Both remain under the Mozilla Public License, version 2.0, as does this repository (`LICENSE`).
The copyright in the parts taken from the framework stays with its contributors. Naming the
framework here does not mean that OpenMRS has reviewed or endorses this work.
