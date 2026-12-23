/** @license
 DJSON Viewer and Formatter | MIT License
 Copyright 2017 Dario De Santis

 Permission is hereby granted, free of charge, to any person obtaining a copy of
 this software and associated documentation files (the "Software"), to deal in
 the Software without restriction, including without limitation the rights to
 use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies
 of the Software, and to permit persons to whom the Software is furnished to do
 so, subject to the following conditions:

 The above copyright notice and this permission notice shall be included in all
 copies or substantial portions of the Software.

 THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 SOFTWARE.

 */

(function () {

    "use strict";

    var supportedThemes = ["default", "monokai", "xcode", "solarized", "darkorange", "halewa"];
    var themeChooserSelect = document.getElementById("themeChooserSelectContainer").firstElementChild;
    var themeChooserPreview = document.getElementById("themeChooserPreview");

    chrome.storage.local.get(null, function (stored) {
        var theme = stored.theme;
        supportedThemes.forEach(function (themeName) {
            var option = document.createElement('option');
            option.value = themeName;
            option.innerText = themeName;
            if (theme && theme === themeName) {
                option.selected = 'selected';
                themeChooserPreview.setAttribute('data-theme', themeName);
            }
            themeChooserSelect.appendChild(option);
        });

        themeChooserSelect.addEventListener('change', function () {
            var selectedTheme = this.options[this.selectedIndex].value;
            themeChooserPreview.setAttribute('data-theme', selectedTheme);
            chrome.storage.local.set({ theme: selectedTheme });
        });

        function optionInit(checkBoxId) {
            var checkbox = document.getElementById(checkBoxId);
            var storeItemName = checkBoxId.replace("Checkbox", "");
            var storedValue = stored[storeItemName];
            if (storedValue === "true" || storedValue === true) {
                checkbox.checked = true;
            }
            checkbox.addEventListener('click', function () {
                if (checkbox.checked) {
                    var update = {};
                    update[storeItemName] = "true";
                    chrome.storage.local.set(update);
                } else {
                    chrome.storage.local.remove(storeItemName);
                }
            });
        }

        optionInit("startCollapsedCheckbox");
        optionInit("startCollapsedIfBigCheckbox");
        optionInit("showAlwaysCountCheckbox");
        optionInit("hideLineNumbersCheckbox");
    });

})();
