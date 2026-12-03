# QR encoder notices

The offline ArkUI QR encoder adapts the matrix-generation implementation from
[uqr 0.1.3](https://github.com/unjs/uqr), by Project Nayuki and Anthony Fu.
The adaptation adds explicit ArkTS types and checked array access, and retains only
numeric, alphanumeric, and UTF-8 matrix encoding with fixed correction levels.
No network access or HarmonyOS QR widget is used.

Canonical parity fixtures are produced by `packages/arkui/scripts/generate-qr-fixtures.mjs`
from the repository-pinned uqr 0.1.3 dependency. Review the encoder and fixtures together
when that dependency changes. The full license is also packaged as
`src/main/resources/rawfile/lumen-qr-LICENSE.txt`.

```text
MIT License

Copyright (c) Project Nayuki
Copyright (c) 2023 Anthony Fu <https://github.com/antfu>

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
