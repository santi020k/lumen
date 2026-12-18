---
"@santi020k/lumen-elements": major
"@santi020k/lumen": major
---

Load Elements chart and phone elements on demand. `defineLumenElements` registers every other element at once and loads the chart or phone module the first time it registers one, so registering any other component loads 142.6 KB gzip instead of 179.2 KB. Chart constructors and `defineLumenChartElements` move to `@santi020k/lumen-elements/charts`, and the phone constructors and `defineLumenPhoneElements` to `@santi020k/lumen-elements/phone`. Elements now pass properties set before they were defined to their setters, and `lumen doctor` reports moved constructor imports as `moved-elements-export`.
