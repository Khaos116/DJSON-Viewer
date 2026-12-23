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

    function escapeHTML(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function camelToKebab(str) {
        return str.replace(/[A-Z]/g, function (m) {
            return '-' + m.toLowerCase();
        });
    }

    function VText(text) {
        this._text = String(text);
    }
    VText.prototype.cloneNode = function () {
        return new VText(this._text);
    };
    VText.prototype.toHTML = function () {
        return escapeHTML(this._text);
    };

    function VElement(tag) {
        this._tag = tag.toLowerCase();
        this._classes = [];
        this._attrs = {};
        this._children = [];
        this._rawInnerHTML = null;
        this.id = '';
        this.href = '';
        this.style = {};
        var self = this;
        this.classList = {
            add: function (cls) {
                if (self._classes.indexOf(cls) === -1) {
                    self._classes.push(cls);
                }
            }
        };
    }
    Object.defineProperty(VElement.prototype, 'className', {
        get: function () { return this._classes.join(' '); },
        set: function (val) { this._classes = val ? String(val).trim().split(/\s+/) : []; }
    });
    Object.defineProperty(VElement.prototype, 'innerText', {
        get: function () { return this._children.map(function (c) { return c._text || ''; }).join(''); },
        set: function (val) { this._rawInnerHTML = null; this._children = [new VText(val)]; }
    });
    Object.defineProperty(VElement.prototype, 'textContent', {
        get: function () { return this.innerText; },
        set: function (val) { this.innerText = val; }
    });
    Object.defineProperty(VElement.prototype, 'innerHTML', {
        get: function () {
            if (this._rawInnerHTML !== null) return this._rawInnerHTML;
            return this._children.map(function (c) { return c.toHTML(); }).join('');
        },
        set: function (val) {
            this._children = [];
            this._rawInnerHTML = String(val);
        }
    });
    Object.defineProperty(VElement.prototype, 'outerHTML', {
        get: function () { return this.toHTML(); }
    });
    VElement.prototype.setAttribute = function (k, v) {
        this._attrs[k] = String(v);
    };
    VElement.prototype.appendChild = function (child) {
        this._rawInnerHTML = null;
        this._children.push(child);
        return child;
    };
    VElement.prototype.removeChild = function (child) {
        var idx = this._children.indexOf(child);
        if (idx !== -1) this._children.splice(idx, 1);
        return child;
    };
    VElement.prototype.cloneNode = function (deep) {
        var clone = new VElement(this._tag);
        clone._classes = this._classes.slice();
        for (var k in this._attrs) {
            if (this._attrs.hasOwnProperty(k)) clone._attrs[k] = this._attrs[k];
        }
        for (var s in this.style) {
            if (this.style.hasOwnProperty(s)) clone.style[s] = this.style[s];
        }
        clone.id = this.id;
        clone.href = this.href;
        if (deep) {
            if (this._rawInnerHTML !== null) {
                clone._rawInnerHTML = this._rawInnerHTML;
            } else {
                clone._children = this._children.map(function (c) { return c.cloneNode(true); });
            }
        }
        return clone;
    };
    VElement.prototype.toHTML = function () {
        var attrs = '';
        if (this.id) attrs += ' id="' + escapeHTML(this.id) + '"';
        if (this._classes.length > 0) attrs += ' class="' + escapeHTML(this._classes.join(' ')) + '"';
        if (this.href) attrs += ' href="' + escapeHTML(this.href) + '"';
        var styleParts = [];
        for (var s in this.style) {
            if (this.style.hasOwnProperty(s) && this.style[s]) {
                styleParts.push(camelToKebab(s) + ':' + this.style[s]);
            }
        }
        if (styleParts.length > 0) attrs += ' style="' + escapeHTML(styleParts.join(';')) + '"';
        for (var k in this._attrs) {
            if (this._attrs.hasOwnProperty(k)) {
                attrs += ' ' + k + '="' + escapeHTML(this._attrs[k]) + '"';
            }
        }
        return '<' + this._tag + attrs + '>' + this.innerHTML + '</' + this._tag + '>';
    };

    var doc = {
        createElement: function (tag) { return new VElement(tag); },
        createTextNode: function (text) { return new VText(text); }
    };

    var obj,
        path,
        numChildClasses,
        lineNumber,
        fns = {
            copyPath: function (info, tab) {
                copy(path, tab);
            },
            copyValue: function(info, tab) {
                if(path && path.length > 1 && obj) {
                    var prop = path.substring(1);
                    if(path.charAt(1) === "."){
                        prop = prop.substring(1);
                    }
                    var result = Object.byString(obj, prop);
                    if(typeof result === "object"){
                        result = JSON.stringify(Object.byString(obj, prop));
                    }
                    copy(result, tab);
                }
            },
            copyKey: function (info, tab) {
                if(path && path.length > 1) {
                    if(path.slice(-1) === "]") {
                        path = path.replace(/\[\d\]$/, '');
                    }
                    if(path.length > 1) {
                        copy(path.substring(path.lastIndexOf(".") + 1), tab);
                    }
                }
            },
            _viewJSON: function (info, stripSlashes) {
                if(typeof info.selectionText === "undefined") return;
                var str = info.selectionText;
                if(!str || str.length === 0) return;
                try {
                    if(stripSlashes) {
                        str = str.replace(/\\(.)/mg, "$1");
                    }
                    if( typeof JSON.parse(str) === "undefined" ) return;
                    openJsonTab(str);
                } catch (e) {}
            },
            viewJSON: function (info) {
                this._viewJSON(info, false);
            },
            viewStripedJSON: function (info) {
                this._viewJSON(info, true);
            }
        };

    // Constants
    var
        TYPE_STRING = 1,
        TYPE_NUMBER = 2,
        TYPE_OBJECT = 3,
        TYPE_ARRAY = 4,
        TYPE_BOOL = 5,
        TYPE_NULL = 6
        ;

    // Utility functions
    function removeComments(str) {
        str = ('__' + str + '__').split('');
        var mode = {
            singleQuote: false,
            doubleQuote: false,
            regex: false,
            blockComment: false,
            lineComment: false,
            condComp: false
        };
        for (var i = 0, l = str.length; i < l; i++) {
            if (mode.regex) {
                if (str[i] === '/' && str[i - 1] !== '\\') {
                    mode.regex = false;
                }
                continue;
            }
            if (mode.singleQuote) {
                if (str[i] === "'" && str[i - 1] !== '\\') {
                    mode.singleQuote = false;
                }
                continue;
            }
            if (mode.doubleQuote) {
                if (str[i] === '"' && str[i - 1] !== '\\') {
                    mode.doubleQuote = false;
                }
                continue;
            }
            if (mode.blockComment) {
                if (str[i] === '*' && str[i + 1] === '/') {
                    str[i + 1] = '';
                    mode.blockComment = false;
                }
                str[i] = '';
                continue;
            }
            if (mode.lineComment) {
                if (str[i + 1] === '\n' || str[i + 1] === '\r') {
                    mode.lineComment = false;
                }
                str[i] = '';
                continue;
            }
            if (mode.condComp) {
                if (str[i - 2] === '@' && str[i - 1] === '*' && str[i] === '/') {
                    mode.condComp = false;
                }
                continue;
            }
            mode.doubleQuote = str[i] === '"';
            mode.singleQuote = str[i] === "'";
            if (str[i] === '/') {
                if (str[i + 1] === '*' && str[i + 2] === '@') {
                    mode.condComp = true;
                    continue;
                }
                if (str[i + 1] === '*') {
                    str[i] = '';
                    mode.blockComment = true;
                    continue;
                }
                if (str[i + 1] === '/') {
                    str[i] = '';
                    mode.lineComment = true;
                    continue;
                }
                mode.regex = true;
            }
        }
        return str.join('').slice(2, -2);
    }

    function firstJSONCharIndex(s) {
        var arrayIdx = s.indexOf('['),
            objIdx = s.indexOf('{'),
            idx = 0
            ;
        if (arrayIdx !== -1) {
            idx = arrayIdx;
        }
        if (objIdx !== -1) {
            if (arrayIdx === -1) {
                idx = objIdx;
            } else {
                idx = Math.min(objIdx, arrayIdx);
            }
        }
        return idx;
    }

    // Template elements
    var baseSpan = doc.createElement('span');

    function getSpanBoth(innerText, className) {
        var span = baseSpan.cloneNode(false);
        span.className = className;
        span.innerText = innerText;
        return span;
    }

    function getSpanClass(className) {
        var span = baseSpan.cloneNode(false);
        span.className = className;
        return span;
    }

    // Create template nodes
    var templatesObj = {
        t_dObj: getSpanClass('dObj'),
        t_exp: getSpanClass('expander'),
        t_key: getSpanClass('key'),
        t_string: getSpanClass('s'),
        t_number: getSpanClass('n'),
        t_nested: getSpanClass('nested'),

        t_null: getSpanBoth('null', 'nl'),
        t_true: getSpanBoth('true', 'bl'),
        t_false: getSpanBoth('false', 'bl'),

        t_oBrace: getSpanBoth('{', 'b'),
        t_cBrace: getSpanBoth('}', 'b lastB'),
        t_oBracket: getSpanBoth('[', 'b'),
        t_cBracket: getSpanBoth(']', 'b lastB'),

        t_ellipsis: getSpanClass('ellipsis'),
        t_blockInner: getSpanClass('blockInner'),

        t_colonAndSpace: doc.createTextNode(':\u00A0'),
        t_commaText: doc.createTextNode(','),
        t_dblqText: doc.createTextNode('"')
    };

    // Core recursive DOM-building function
    function getdObjDOM(value, keyName, startCollapsed, isRoot, hideLineNumber) {
        var type,
            dObj,
            nonZeroSize,
            templates = templatesObj, // bring into scope for tiny speed boost
            objKey,
            keySpan,
            valueElement,
            dObjChildLength = 0
            ;

        // Establish value type
        if (typeof value === 'string') {
            type = TYPE_STRING;
        } else if (typeof value === 'number') {
            type = TYPE_NUMBER;
        } else if (value === false || value === true) {
            type = TYPE_BOOL;
        } else if (value === null) {
            type = TYPE_NULL;
        } else if (value instanceof Array) {
            type = TYPE_ARRAY;
        } else {
            type = TYPE_OBJECT;
        }

        // Root node for this dObj
        dObj = templates.t_dObj.cloneNode(false);
        if (!hideLineNumber) {
            dObj.setAttribute('line-number', lineNumber++);
        }

        // Add an 'expander' first (if this is object/array with non-zero size)
        if (type === TYPE_OBJECT || type === TYPE_ARRAY) {
            nonZeroSize = false;
            for (objKey in value) {
                if (value.hasOwnProperty(objKey)) {
                    nonZeroSize = true;
                    break; // no need to keep counting; only need one
                }
            }
            if (nonZeroSize) {
                dObj.appendChild(templates.t_exp.cloneNode(false));
            }
        }

        // If there's a key, add that before the value
        if (keyName !== false) { // NB: "" is a legal keyname in JSON
            // This dObj must be an object property
            dObj.classList.add('dObjProp');
            // Create a span for the key name
            keySpan = templates.t_key.cloneNode(false);
            keySpan.textContent = JSON.stringify(keyName).slice(1, -1); // remove quotes
            // Add it to dObj, with quote marks
            dObj.appendChild(templates.t_dblqText.cloneNode(false));
            dObj.appendChild(keySpan);
            dObj.appendChild(templates.t_dblqText.cloneNode(false));
            // Also add ":&nbsp;" (colon and non-breaking space)
            dObj.appendChild(templates.t_colonAndSpace.cloneNode(false));
        }
        else {
            // This is an array element instead
            dObj.classList.add('arrElem');
        }

        // Generate DOM for this value
        var blockInner, childdObj;
        switch (type) {
            case TYPE_STRING:
                // If string is a URL, get a link, otherwise get a span
                var innerStringEl = baseSpan.cloneNode(false),
                    escapedString = JSON.stringify(value)
                    ;
                escapedString = escapedString.substring(1, escapedString.length - 1); // remove quotes
                if (value.charAt(0) === 'h' && value.substring(0, 4) === 'http') { // crude but fast - some false positives, but rare, and UX doesn't suffer terribly from them.
                    var innerStringA = doc.createElement('A');
                    innerStringA.href = value;
                    innerStringA.innerText = escapedString;
                    innerStringEl.appendChild(innerStringA);
                }
                else {
                    innerStringEl.innerText = escapedString;
                }
                valueElement = templates.t_string.cloneNode(false);
                valueElement.appendChild(templates.t_dblqText.cloneNode(false));
                valueElement.appendChild(innerStringEl);
                valueElement.appendChild(templates.t_dblqText.cloneNode(false));

                // check if is nested json
                try {
                    if( (value.charAt(0) === '{' || value.charAt(0) === '[') && typeof JSON.parse(escapedString.replace(/\\(.)/mg, "$1")) !== "undefined" ) {
                        valueElement.appendChild(templates.t_nested.cloneNode(false));
                    }
                } catch (e){}

                dObj.appendChild(valueElement);
                break;

            case TYPE_NUMBER:
                // Simply add a number element (span.n)
                valueElement = templates.t_number.cloneNode(false);
                valueElement.innerText = value;
                dObj.appendChild(valueElement);
                break;

            case TYPE_OBJECT:
                // Add opening brace
                dObj.appendChild(templates.t_oBrace.cloneNode(true));
                // If any properties, add a blockInner containing k/v pair(s)
                if (nonZeroSize) {
                    // Add ellipsis (empty, but will be made to do something when dObj is collapsed)
                    dObj.appendChild(templates.t_ellipsis.cloneNode(false));
                    // Create blockInner, which indents (don't attach yet)
                    blockInner = templates.t_blockInner.cloneNode(false);
                    // For each key/value pair, add as a dObj to blockInner
                    var count = 0, k, comma;
                    for (k in value) {
                        if (value.hasOwnProperty(k)) {
                            count++;
                            childdObj = getdObjDOM(value[k], k, startCollapsed, false, hideLineNumber);
                            // Add comma
                            comma = templates.t_commaText.cloneNode(false);
                            childdObj.appendChild(comma);
                            blockInner.appendChild(childdObj);
                        }
                    }
                    dObjChildLength = count;
                    // Now remove the last comma
                    childdObj.removeChild(comma);
                    // Add blockInner
                    dObj.appendChild(blockInner);
                }

                // Add closing brace
                var closingBrace = templates.t_cBrace.cloneNode(true);
                if (nonZeroSize) {
                    closingBrace.setAttribute('line-number', lineNumber++);
                }
                dObj.appendChild(closingBrace);
                break;

            case TYPE_ARRAY:
                // Add opening bracket
                dObj.appendChild(templates.t_oBracket.cloneNode(true));
                // If non-zero length array, add blockInner containing inner vals
                if (nonZeroSize) {
                    // Add ellipsis
                    dObj.appendChild(templates.t_ellipsis.cloneNode(false));
                    // Create blockInner (which indents) (don't attach yet)
                    blockInner = templates.t_blockInner.cloneNode(false);
                    // For each key/value pair, add the markup
                    dObjChildLength = value.length;
                    for (var i = 0, lastIndex = dObjChildLength - 1; i < dObjChildLength;
                         i++) {
                        // Make a new dObj, with no key
                        childdObj = getdObjDOM(value[i], false, startCollapsed, false, hideLineNumber);
                        // Add comma if not last one
                        if (i < lastIndex) {
                            childdObj.appendChild(templates.t_commaText.cloneNode(false));
                        }
                        // Append the child dObj
                        blockInner.appendChild(childdObj);
                    }
                    // Add blockInner
                    dObj.appendChild(blockInner);
                }
                // Add closing bracket
                var closingBracket = templates.t_cBracket.cloneNode(true);
                if (nonZeroSize) {
                    closingBracket.setAttribute('line-number', lineNumber++);
                }
                dObj.appendChild(closingBracket);
                break;

            case TYPE_BOOL:
                if (value) {
                    dObj.appendChild(templates.t_true.cloneNode(true));
                } else {
                    dObj.appendChild(templates.t_false.cloneNode(true));
                }
                break;

            case TYPE_NULL:
                dObj.appendChild(templates.t_null.cloneNode(true));
                break;
        }

        if (dObjChildLength > 0) {
            if(typeof startCollapsed !== "undefined" && startCollapsed != null && !isRoot) {
                dObj.classList.add('collapsed');
            }
            dObj.classList.add('numChild' + dObjChildLength);
            numChildClasses[dObjChildLength] = 1;
        }

        return dObj;
    }

    // Function to convert object to an HTML string
    function jsonObjToHTML(obj, jsonpFunctionName, startCollapsed, hideLineNumber) {

        lineNumber = jsonpFunctionName === null ? 1 : 2;

        // reset number of children
        numChildClasses = {};

        // Format object (using recursive dObj builder)
        var rootDObj = getdObjDOM(obj, false, startCollapsed, true, hideLineNumber);

        // The whole DOM is now built.

        // Set class on root node to identify it
        rootDObj.classList.add('rootDObj');

        // create gutter for lineNumbers
        var gutterWidth = 1 + (lineNumber.toString().length * 0.5) + 'rem';
        var gutter = doc.createElement('div');
        gutter.id = 'gutter';
        gutter.style.width = gutterWidth;

        // Make div#formattedJson and append the root dObj
        var divFormattedJson = doc.createElement('DIV');
        divFormattedJson.id = 'formattedJson';
        if (!hideLineNumber) {
            divFormattedJson.style.marginLeft = gutterWidth;
        }
        divFormattedJson.appendChild(rootDObj);

        // Top and tail with JSONP padding if necessary
        if (jsonpFunctionName !== null) {
            divFormattedJson.innerHTML =
                '<div id="jsonpOpener" ' + (!hideLineNumber ? ' line-number="1"' : '') +'>' + jsonpFunctionName + ' ( </div>' +
                divFormattedJson.innerHTML +
                '<div id="jsonpCloser" ' + (!hideLineNumber ? ' line-number="' + lineNumber + '"' : '') +'>)</div>';
        }

        // Return the HTML
        return (!hideLineNumber ? gutter.outerHTML : '') + divFormattedJson.outerHTML;
    }

    function copy(value, tab) {
        if (typeof value === "boolean" || (value && (typeof value === "number" || value.length > 0))) {
            if (tab && typeof tab.id === "number") {
                chrome.tabs.sendMessage(tab.id, { type: 'DJSON_COPY', text: String(value) });
            }
        }
    }

    function createContextMenu() {
        var swallowErorrs = function(){
            var err = chrome.runtime.lastError;
            if(err && err.hasOwnProperty('message') && err.message.indexOf('Cannot create item with duplicate id') === -1) {
                console.warn('Context menu error ignored:', err);
            }
        };

        chrome.contextMenus.create({
            title : "DJSON",
            id: "djson",
            contexts : [ "page", "selection", "link" ]
        }, swallowErorrs);

        chrome.contextMenus.create({
            title : "Copy Value",
            id: "copyValue",
            parentId: "djson",
            contexts : [ "page", "selection", "link" ]
        }, swallowErorrs);

        chrome.contextMenus.create({
            title : "Copy Key",
            id: "copyKey",
            parentId: "djson",
            contexts : [ "page", "selection", "link" ]
        }, swallowErorrs);

        chrome.contextMenus.create({
            title : "Copy Path",
            id: "copyPath",
            parentId: "djson",
            contexts : [ "page", "selection", "link" ]
        }, swallowErorrs);

        chrome.contextMenus.create({
            title : "View JSON",
            id: "viewJSON",
            parentId: "djson",
            contexts : [ "selection" ]
        }, swallowErorrs);

        chrome.contextMenus.create({
            title : "View JSON (Strip slashes)",
            id: "viewStripedJSON",
            parentId: "djson",
            contexts : [ "selection" ]
        }, swallowErorrs);
    }

    chrome.contextMenus.onClicked.addListener(function(info, tab) {
        if (fns[info.menuItemId]) {
            fns[info.menuItemId](info, tab);
        }
    });

    function openJsonTab(json) {
        var viewTabUrl = chrome.runtime.getURL('json.html');
        chrome.tabs.query({active: true, currentWindow: true}, function (tabs) {
            var index = tabs && tabs[0] ? tabs[0].index + 1 : undefined;
            chrome.tabs.create({url: viewTabUrl, active: true, index: index}, function (createdTab) {
                if (!createdTab) return;
                var sent = false;
                function onUpdated(tabId, changeInfo) {
                    if (tabId === createdTab.id && changeInfo.status === 'complete' && !sent) {
                        sent = true;
                        chrome.tabs.onUpdated.removeListener(onUpdated);
                        chrome.tabs.sendMessage(createdTab.id, {json: json});
                    }
                }
                chrome.tabs.onUpdated.addListener(onUpdated);
            });
        });
    }

    // Listen for requests from content pages wanting to set up a port
    chrome.runtime.onConnect.addListener(function (port) {

        if (port.name !== 'djson') {
            console.log('DJSON Viewer error - unknown port name ' + port.name, port);
            return;
        }

        port.onMessage.addListener(function (msg) {
            var jsonpFunctionName = null,
                validJsonText
                ;

            if (msg.type === 'OPEN JSON TAB') {
                openJsonTab(msg.json);
            }

            else if (msg.type === 'OPEN OPTION TAB') {
                var viewTabUrl = chrome.runtime.getURL('options.html');
                chrome.tabs.query({url: viewTabUrl, currentWindow: true}, function (tabs) {
                    var tabLenght = tabs.length;
                    if (tabLenght > 0) {
                        chrome.tabs.update(tabs[0].id, {'active': true});
                    } else {
                        chrome.tabs.query({active: true, currentWindow: true}, function (tabs) {
                            var index = tabs && tabs[0] ? tabs[0].index + 1 : undefined;
                            chrome.tabs.create({url: viewTabUrl, active: true, index: index});
                        });
                    }
                });
            }

            else if (msg.type === 'VIEW NESTED') {
                var prop = msg.path.substring(1);
                if(msg.path.charAt(1) === "."){
                    prop = prop.substring(1);
                }
                var result = Object.byString(msg.obj, prop);
                openJsonTab(result);
            }

            else if (msg.type === 'SENDING TEXT') {
                // Try to parse as JSON
                var text = msg.text;

                // Strip any leading garbage, such as a 'while(1);'
                var strippedText = text.substring(firstJSONCharIndex(text));

                try {
                    obj = JSON.parse(strippedText);
                    validJsonText = strippedText;
                }
                catch (e) {

                    // Not JSON; could be JSONP though.
                    // Try stripping 'padding' (if any), and try parsing it again
                    text = text.trim();
                    // Find where the first paren is (and exit if none)
                    var indexOfParen;
                    if (!(indexOfParen = text.indexOf('(') )) {
                        port.postMessage(['NOT JSON', 'no opening parenthesis']);
                        port.disconnect();
                        return;
                    }

                    // Get the substring up to the first "(", with any comments/whitespace stripped out
                    var firstBit = removeComments(text.substring(0, indexOfParen)).trim();
                    if (!firstBit.match(/^[a-zA-Z_$][\.\[\]'"0-9a-zA-Z_$]*$/)) {
                        // The 'firstBit' is NOT a valid function identifier.
                        port.postMessage(['NOT JSON', 'first bit not a valid function name']);
                        port.disconnect();
                        return;
                    }

                    // Find last parenthesis (exit if none)
                    var indexOfLastParen;
                    if (!(indexOfLastParen = text.lastIndexOf(')') )) {
                        port.postMessage(['NOT JSON', 'no closing paren']);
                        port.disconnect();
                        return;
                    }

                    // Check that what's after the last parenthesis is just whitespace, comments, and possibly a semicolon (exit if anything else)
                    var lastBit = removeComments(text.substring(indexOfLastParen + 1)).trim();
                    if (lastBit !== "" && lastBit !== ';') {
                        port.postMessage(
                            ['NOT JSON', 'last closing paren followed by invalid characters']);
                        port.disconnect();
                        return;
                    }

                    // So, it looks like a valid JS function call, but we don't know whether it's JSON inside the parentheses...
                    // Check if the 'argument' is actually JSON (and record the parsed result)
                    text = text.substring(indexOfParen + 1, indexOfLastParen);
                    try {
                        obj = JSON.parse(text);
                        validJsonText = text;
                    }
                    catch (e2) {
                        // Just some other text that happens to be in a function call.
                        // Respond as not JSON, and exit
                        port.postMessage(['NOT JSON',
                                          'looks like a function call, but the parameter is not valid JSON']);
                        return;
                    }

                    jsonpFunctionName = firstBit;
                }

                // If still running, we now have obj, which is valid JSON.

                // Ensure it's not a number or string (technically valid JSON, but no point prettifying it)
                if (typeof obj !== 'object') {
                    port.postMessage(['NOT JSON', 'technically JSON but not an object or array']);
                    port.disconnect();
                    return;
                }

                chrome.storage.local.get(null, function (options) {
                    var optionsJson = JSON.stringify(options);
                    // And send it the message to confirm that we're now formatting (so it can show a spinner)
                    port.postMessage(['FORMATTING', optionsJson]);

                    // Do formatting
                    var startCollapsed = options.startCollapsed || (options.startCollapsedIfBig && text.length > 1000000);
                    var html = jsonObjToHTML(obj, jsonpFunctionName, startCollapsed, options.hideLineNumbers);

                    // Post the HTML string to the content script
                    port.postMessage(['FORMATTED', html, validJsonText, optionsJson, JSON.stringify(Object.keys(numChildClasses))]);
                });
            }

            else if (msg.type === 'COPY PATH') {
                path = msg.path;
                obj = msg.obj;
            }

        });
    });

    // on app install/update register context menu and show changelog on update
    chrome.runtime.onInstalled.addListener(function(details) {
        createContextMenu();
        if(details.reason === "update") {
            chrome.tabs.create({url: chrome.runtime.getURL('changelog.html'), active: true});
        }
    });

    chrome.runtime.onStartup.addListener(function() {
        createContextMenu();
    });

    Object.byString = function(o, s) {
        s = s.replace(/\[(\w+)\]/g, '.$1'); // convert indexes to properties
        s = s.replace(/^\./, '');           // strip a leading dot
        var a = s.split('.');
        for (var i = 0, n = a.length; i < n; ++i) {
            var k = a[i];
            if (k in o) {
                o = o[k];
            } else {
                return;
            }
        }
        return o;
    };

}());