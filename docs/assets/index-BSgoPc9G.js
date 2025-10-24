import{e as p,R as g,m as b}from"./monaco-editor-CNDtedLX.js";import{d as C}from"./diff-SELG1YgQ.js";(function(){const e=document.createElement("link").relList;if(e&&e.supports&&e.supports("modulepreload"))return;for(const o of document.querySelectorAll('link[rel="modulepreload"]'))i(o);new MutationObserver(o=>{for(const n of o)if(n.type==="childList")for(const s of n.addedNodes)s.tagName==="LINK"&&s.rel==="modulepreload"&&i(s)}).observe(document,{childList:!0,subtree:!0});function t(o){const n={};return o.integrity&&(n.integrity=o.integrity),o.referrerPolicy&&(n.referrerPolicy=o.referrerPolicy),o.crossOrigin==="use-credentials"?n.credentials="include":o.crossOrigin==="anonymous"?n.credentials="omit":n.credentials="same-origin",n}function i(o){if(o.ep)return;o.ep=!0;const n=t(o);fetch(o.href,n)}})();function w(f){const e=f.added?"new":f.removed?"old":"same",t=f.value.split(`
`);return t[t.length-1]===""&&t.pop(),t.map(i=>({type:e,line:i}))}function m(f,e){return C(f,e,{ignoreNewlineAtEof:!0}).flatMap(w)}class v{static idCounter=0;_id;_domNode;_lineNumber;_editor;_index;_total;allowEditorOverflow=!0;constructor(e,t,i,o,n,s,r,a){this._id=`diff-button-widget-${v.idCounter++}`,this._editor=e,this._lineNumber=i,this._index=o,this._total=n,this._domNode=this.createDomNode(t,s,r,a)}createDomNode(e,t,i,o){const n=document.createElement("div");n.className="diff-buttons-overlay-widget diff-buttons-overlay-widget-hidden";const s=document.createElement("div");s.className="diff-nav-container";const r=document.createElement("button");r.textContent="↑",r.className="diff-nav-button",r.title="Previous change",r.disabled=this._index===0,r.addEventListener("click",c=>{c.stopPropagation(),o("prev")});const a=document.createElement("span");a.className="diff-index-label",a.textContent=`${this._index+1}/${this._total}`;const l=document.createElement("button");l.textContent="↓",l.className="diff-nav-button",l.title="Next change",l.disabled=this._index===this._total-1,l.addEventListener("click",c=>{c.stopPropagation(),o("next")}),s.appendChild(r),s.appendChild(a),s.appendChild(l);const d=document.createElement("button");d.textContent="✓",d.className="diff-accept-button",d.title="Accept this change",d.addEventListener("click",c=>{c.stopPropagation(),t(e.id)}),d.addEventListener("mouseenter",()=>{d.style.opacity="1"}),d.addEventListener("mouseleave",()=>{d.style.opacity="0.8"});const h=document.createElement("button");return h.textContent="✗",h.className="diff-reject-button",h.title="Reject this change",h.addEventListener("click",c=>{c.stopPropagation(),i(e.id)}),h.addEventListener("mouseenter",()=>{h.style.opacity="1"}),h.addEventListener("mouseleave",()=>{h.style.opacity="0.8"}),n.appendChild(s),n.appendChild(d),n.appendChild(h),n}getId(){return this._id}getDomNode(){return this._domNode}getPosition(){const e=this._editor.getLayoutInfo(),t=this._editor.getOption(p.EditorOption.lineHeight),i=this._editor.getTopForLineNumber(this._lineNumber,!0),o=this._editor.getScrollTop(),n=i+t-o,s=e.contentLeft+e.contentWidth-240;return{preference:{top:n,left:s}}}show(){this.getDomNode().classList.remove("diff-buttons-overlay-widget-hidden")}hide(){this.getDomNode().classList.add("diff-buttons-overlay-widget-hidden")}getLineNumber(){return this._lineNumber}}function E(f,e){const t=document.createElement("div");t.className="removed-lines-zone-widget",t.style.position="relative",t.style.width="100%";const i=e.getOptions(),o=i.get(p.EditorOption.lineHeight),n=i.get(p.EditorOption.fontInfo),s=i.get(p.EditorOption.layoutInfo),r=f.length*o;t.style.height=`${r}px`,t.style.backgroundColor="var(--vscode-diffEditor-removedLineBackground, rgba(255, 0, 0, 0.15))";const a=document.createElement("div");a.style.position="absolute",a.style.left="0",a.style.top="0",a.style.width=`${s.lineNumbersWidth}px`,a.style.height="100%",a.style.backgroundColor="var(--vscode-editorGutter-background, #282c34)",a.style.zIndex="3",t.appendChild(a);const l=document.createElement("div");return l.className="inline-diff-removed-content",l.style.position="absolute",l.style.left=`${s.contentLeft}px`,l.style.top="0",l.style.fontFamily=n.fontFamily,l.style.fontSize=`${n.fontSize}px`,l.style.lineHeight=`${o}px`,l.style.userSelect="none",l.style.pointerEvents="none",l.style.opacity="0.7",f.forEach((d,h)=>{const c=document.createElement("div");c.className="inline-diff-removed-line",c.style.position="absolute",c.style.top=`${h*o}px`,c.style.height=`${o}px`,c.style.whiteSpace="pre",c.textContent=d||" ",l.appendChild(c)}),t.appendChild(l),t}class V{diffLines=[];viewZones=[];overlayWidgets=[];decorationsCollection;oldContent;diffBlocks=[];blockCounter=0;versionHistory=new Map;currentVersionId=0;changeListener=null;scrollListener=null;mouseListener=null;mouseUpdateTimer=null;editor;constructor(e,t,i,o){this.oldContent=t,this.diffLines=m(t,i);const n=this.diffLines.filter(r=>r.type!=="old").map(r=>r.line).join(`
`);this.editor=p.create(e,{value:n,language:"typescript",theme:"vs-dark",minimap:{enabled:!1},scrollBeyondLastLine:!0,automaticLayout:!0,lineNumbers:"on",glyphMargin:!0,padding:{top:0,bottom:100},...o}),this.decorationsCollection=this.editor.createDecorationsCollection();const s=this.editor.getModel();s&&(this.currentVersionId=s.getAlternativeVersionId(),this.saveVersionState(this.currentVersionId)),this.setupChangeListener(),this.setupScrollListener(),this.setupMouseListener(),this.applyDiff()}saveVersionState(e){if(this.versionHistory.set(e,{oldContent:this.oldContent,editorContent:this.editor.getValue()}),this.versionHistory.size>100){const t=this.versionHistory.keys().next().value;t!==void 0&&this.versionHistory.delete(t)}console.log(`Saved version state: versionId=${e}, history size=${this.versionHistory.size}`)}restoreVersionState(e){const t=this.versionHistory.get(e);if(!t){console.warn(`Version state not found: versionId=${e}`);return}console.log(`Restoring version state: versionId=${e}`),this.oldContent=t.oldContent,this.applyDiff()}setupScrollListener(){this.scrollListener=this.editor.onDidScrollChange(()=>{this.overlayWidgets.forEach(e=>{this.editor.layoutOverlayWidget(e)})})}setupMouseListener(){this.mouseListener=this.editor.onMouseMove(e=>{this.mouseUpdateTimer===null&&(this.mouseUpdateTimer=window.setTimeout(()=>{this.updateWidgetVisibility(e),this.mouseUpdateTimer=null},50))})}updateWidgetVisibility(e){if(this.overlayWidgets.length===0)return;const t=this.editor.getVisibleRanges();if(t.length===0){this.overlayWidgets.forEach(l=>l.hide());return}const i=t[0].startLineNumber,o=t[t.length-1].endLineNumber,n=e.target.position;if(!n){if(this.overlayWidgets.some(d=>{const c=d.getDomNode().getBoundingClientRect();return e.event.posx>=c.left&&e.event.posx<=c.right&&e.event.posy>=c.top&&e.event.posy<=c.bottom}))return;this.overlayWidgets.forEach(d=>d.hide());return}const s=n.lineNumber;let r=null,a=1/0;if(this.overlayWidgets.forEach(l=>{const d=l.getLineNumber();if(d>=i&&d<=o){const h=Math.abs(d-s);h<a&&(a=h,r=l)}}),!r){this.overlayWidgets.forEach(l=>l.hide());return}this.overlayWidgets.forEach(l=>{l===r?l.show():l.hide()})}setupChangeListener(){this.changeListener=this.editor.onDidChangeModelContent(e=>{console.log("onDidChangeModelContent",e.versionId);const t=this.editor.getModel();if(!t)return;console.log("getAlternativeVersionId",t.getAlternativeVersionId());const i=t.getAlternativeVersionId();if(console.log(`Content changed: versionId=${i}, isUndoing=${e.isUndoing}, isRedoing=${e.isRedoing}`),e.isUndoing){console.log("Detected Undo operation"),this.restoreVersionState(i),this.currentVersionId=i;return}if(e.isRedoing){console.log("Detected Redo operation"),this.restoreVersionState(i),this.currentVersionId=i;return}})}calculateDiffBlocks(){this.diffBlocks=[],this.diffLines=m(this.oldContent,this.editor.getValue());let e=1,t=0,i=0;for(;i<this.diffLines.length;){const o=this.diffLines[i];if(o.type==="old"||o.type==="new"){let n=e,s=t;const r=[];for(;i<this.diffLines.length&&this.diffLines[i].type==="old";)r.push(this.diffLines[i].line),t++,i++;const a=[];for(;i<this.diffLines.length&&this.diffLines[i].type==="new";)a.push(this.diffLines[i].line),e++,i++;const l={startLine:n,numRed:r.length,numGreen:a.length,status:"pending",id:`diff-block-${this.blockCounter++}`,oldLines:r,newLines:a,oldStartLineInContent:s};this.diffBlocks.push(l)}else e++,t++,i++}}renderDiff(){this.clearViewZones(),this.clearOverlayWidgets();const e=[];this.diffBlocks.forEach((t,i)=>{const o=t.startLine,n=t.oldLines,s=t.numGreen;if(n.length>0){const r=o-1;this.editor.changeViewZones(a=>{const l=E(n,this.editor),d={afterLineNumber:r,heightInLines:n.length,domNode:l,suppressMouseDown:!0},h=a.addZone(d);this.viewZones.push(h)})}if(s>0){const r=o,a=r+s-1;e.push({range:new g(r,1,a,1),options:{isWholeLine:!0,className:"inline-diff-added-line",linesDecorationsClassName:"inline-diff-added-gutter"}}),this.createButtonZone(t,a,i,this.diffBlocks.length)}else{const r=o-1;r>=0&&this.createButtonZone(t,r,i,this.diffBlocks.length)}}),this.decorationsCollection.set(e)}applyDiff(){this.calculateDiffBlocks(),this.renderDiff(),console.log(this.diffBlocks)}clearViewZones(){this.viewZones.length>0&&(this.editor.changeViewZones(e=>{this.viewZones.forEach(t=>e.removeZone(t))}),this.viewZones=[])}clearOverlayWidgets(){this.overlayWidgets.forEach(e=>{this.editor.removeOverlayWidget(e)}),this.overlayWidgets=[]}createButtonZone(e,t,i,o){const n=new v(this.editor,e,t,i,o,s=>this.acceptDiffBlock(s),s=>this.rejectDiffBlock(s),s=>this.navigateToDiffBlock(i,s));this.editor.addOverlayWidget(n),this.overlayWidgets.push(n)}navigateToDiffBlock(e,t){const i=t==="prev"?e-1:e+1;if(i<0||i>=this.diffBlocks.length)return;const o=this.diffBlocks[i];o&&(console.log(o.startLine),this.editor.revealLineNearTop(o.startLine,p.ScrollType.Smooth))}clearAllDecorations(){this.decorationsCollection.clear(),this.clearViewZones(),this.clearOverlayWidgets()}acceptDiffBlock(e,t=!1){const i=this.diffBlocks.find(s=>s.id===e);if(!i)return;const o=this.oldContent.split(`
`);o.splice(i.oldStartLineInContent,i.numRed,...i.newLines),this.oldContent=o.join(`
`),this.editor.executeEdits("accept-diff",[{range:new g(i.startLine,1,i.startLine+i.numGreen,1),text:i.newLines.map(s=>s+`
`).join("")}]),t||this.applyDiff();const n=this.editor.getModel();n&&(this.currentVersionId=n.getAlternativeVersionId(),this.saveVersionState(this.currentVersionId)),console.log(`Accepted diff block: ${e}`)}rejectDiffBlock(e){const t=this.diffBlocks.find(s=>s.id===e);if(!t||!this.editor.getModel())return;const o=t.startLine,n=t.startLine+t.numGreen-1;if(t.numGreen>0){const s=new g(o,1,n+1,1),r=t.oldLines.join(`
`)+(t.oldLines.length>0?`
`:"");this.editor.pushUndoStop(),this.editor.executeEdits("reject-diff",[{range:s,text:r}]),this.editor.pushUndoStop()}setTimeout(()=>{this.applyDiff();const s=this.editor.getModel();s&&(this.currentVersionId=s.getAlternativeVersionId(),this.saveVersionState(this.currentVersionId)),console.log(`Rejected diff block: ${e}`)},0)}getDiffBlocks(){return this.diffBlocks}acceptAll(){const e=this.editor.getValue();this.oldContent=e,this.editor.executeEdits("accept-diff",[{range:new g(0,1,(this.editor.getModel()?.getLineCount()||0)+1,1),text:e}]),this.applyDiff();const t=this.editor.getModel();t&&(this.currentVersionId=t.getAlternativeVersionId(),this.saveVersionState(this.currentVersionId))}rejectAll(){this.editor.pushUndoStop(),this.editor.executeEdits("reject-diff",[{range:new g(0,1,(this.editor.getModel()?.getLineCount()||0)+1,1),text:this.oldContent}]),this.editor.pushUndoStop(),this.applyDiff();const e=this.editor.getModel();e&&(this.currentVersionId=e.getAlternativeVersionId(),this.saveVersionState(this.currentVersionId))}getOldContent(){return this.oldContent}getEditor(){return this.editor}getValue(){return this.editor.getValue()}setValue(e){this.editor.setValue(e)}getValueInRange(e){return this.editor.getModel()?.getValueInRange(e)||""}insertText(e,t){if(t)this.editor.executeEdits("insert-text",[{range:new g(t.lineNumber,t.column,t.lineNumber,t.column),text:e,forceMoveMarkers:!0}]);else{const i=this.editor.getPosition();i&&this.editor.executeEdits("insert-text",[{range:new g(i.lineNumber,i.column,i.lineNumber,i.column),text:e,forceMoveMarkers:!0}])}}replaceText(e,t){this.editor.executeEdits("replace-text",[{range:e,text:t,forceMoveMarkers:!0}])}getPosition(){return this.editor.getPosition()}setPosition(e){this.editor.setPosition(e)}getSelectedText(){const e=this.editor.getSelection();return e?this.getValueInRange(e):""}setSelection(e){this.editor.setSelection(e)}getModel(){return this.editor.getModel()}addDecorations(e){this.decorationsCollection.set(e)}getLineContent(e){return this.editor.getModel()?.getLineContent(e)||""}getLineCount(){return this.editor.getModel()?.getLineCount()||0}focus(){this.editor.focus()}revealPosition(e){this.editor.revealPosition(e)}revealLine(e){this.editor.revealLine(e)}executeEdits(e,t){this.editor.executeEdits(e,t)}getOptions(){return this.editor.getOptions()}updateOptions(e){this.editor.updateOptions(e)}onDidChangeModelContent(e){return this.editor.onDidChangeModelContent(e)}onDidChangeCursorPosition(e){return this.editor.onDidChangeCursorPosition(e)}onDidChangeCursorSelection(e){return this.editor.onDidChangeCursorSelection(e)}getSelection(){return this.editor.getSelection()}editToDiff(e,t){const i=this.editor.getValue();if(!this.editor.getModel())return;const n=i.split(`
`),s=e.startLineNumber-1,r=e.endLineNumber-1,a=e.startColumn-1,l=e.endColumn-1;let d="";for(let u=0;u<s;u++)d+=n[u]+`
`;s<n.length&&(d+=n[s].substring(0,a)),d+=t,r<n.length&&(d+=n[r].substring(l),r<n.length-1&&(d+=`
`));for(let u=r+1;u<n.length;u++)d+=n[u],u<n.length-1&&(d+=`
`);const c=m(i,d).filter(u=>u.type!=="old").map(u=>u.line).join(`
`);this.editor.setValue(c),this.blockCounter=0,this.applyDiff(),console.log(`Created diff display, range: ${e.startLineNumber}:${e.startColumn}-${e.endLineNumber}:${e.endColumn}`)}getCurrentVersionId(){return this.currentVersionId}getVersionHistorySize(){return this.versionHistory.size}getVersionHistoryInfo(){const e=[];return this.versionHistory.forEach((t,i)=>{e.push({versionId:i,oldContent:t.oldContent.substring(0,100)+"..."})}),e}dispose(){this.changeListener&&(this.changeListener.dispose(),this.changeListener=null),this.scrollListener&&(this.scrollListener.dispose(),this.scrollListener=null),this.mouseListener&&(this.mouseListener.dispose(),this.mouseListener=null),this.mouseUpdateTimer!==null&&(window.clearTimeout(this.mouseUpdateTimer),this.mouseUpdateTimer=null),this.versionHistory.clear(),this.clearViewZones(),this.clearOverlayWidgets(),this.decorationsCollection.clear(),this.editor.dispose()}}const N=`/**
 * Quick sort function
 * @param arr Array to be sorted
 * @returns New sorted array
 */
function quickSort(arr: number[]): number[] {
  // 基准情况：数组为空或只有一个元素
  if (arr.length <= 1) {
    return arr;
  }

  // Choose pivot element (here we choose the middle element)
  const pivotIndex = Math.floor(arr.length / 2);
  const pivot = arr[pivotIndex];

  // Partition
  const less: number[] = [];
  const equal: number[] = [];
  const greater: number[] = [];

  for (let i = 0; i < arr.length; i++) {
    if (arr[i] < pivot) {
      less.push(arr[i]);
    } else if (arr[i] === pivot) {
      equal.push(arr[i]);
    } else {
      greater.push(arr[i]);
    }
  }

  // Recursively sort and merge
  return [...quickSort(less), ...equal, ...quickSort(greater)];
}

// Test
const numbers = [64, 34, 25, 12, 22, 11, 90];
console.log("Original array:", numbers);
console.log("Sorted:", quickSort(numbers));`,S=`/**
 * Quick Sort - Optimized Version
 * 
 * Quick sort is an efficient sorting algorithm using divide-and-conquer strategy:
 * 1. Choose a pivot element
 * 2. Partition the array into three parts: less than pivot, equal to pivot, greater than pivot
 * 3. Recursively sort the less than and greater than parts
 * 4. Merge the results
 * 
 * Time Complexity:
 * - Average case: O(n log n) - Each partition roughly divides the array in half
 * - Best case: O(n log n) - Each chosen pivot divides the array in half
 * - Worst case: O(n²) - Each chosen pivot is the maximum or minimum element
 * 
 * Space Complexity: O(log n) - Depth of recursive call stack
 * 
 * Characteristics:
 * - Unstable sort (relative positions of equal elements may change)
 * - In-place sort (can modify original array)
 * - Divide-and-conquer approach
 * 
 * @param arr Array to be sorted
 * @param compareFn Optional comparison function, defaults to numeric comparison
 * @returns New sorted array
 */
function quickSort<T = number>(
  arr: T[],
  compareFn: (a: T, b: T) => number = (a, b) => (a as number) - (b as number)
): T[] {
  // 基准情况：数组为空或只有一个元素时直接返回
  if (arr.length <= 1) {
    return [...arr]; // Return new array to avoid modifying original array
  }

  // Choose pivot element (use middle element as pivot to avoid worst case)
  const pivotIndex = Math.floor(arr.length / 2);
  const pivot = arr[pivotIndex];

  // Three-way partition: divide array into less than, equal to, greater than parts
  const less: T[] = [];    // Elements less than pivot
  const equal: T[] = [];   // Elements equal to pivot
  const greater: T[] = []; // Elements greater than pivot

  // Iterate through array and distribute elements to corresponding partitions
  for (const element of arr) {
    const comparison = compareFn(element, pivot);
    if (comparison < 0) {
      less.push(element);
    } else if (comparison === 0) {
      equal.push(element);
    } else {
      greater.push(element);
    }
  }

  // Recursively sort less than and greater than parts, then merge results
  // Note: equal part doesn't need sorting
  return [...quickSort(less, compareFn), ...equal, ...quickSort(greater, compareFn)];
}

// Usage example
const numbers = [64, 34, 25, 12, 22, 11, 90, 88, 45, 50];
console.log("Original array:", numbers);
console.log("Ascending order:", quickSort(numbers));
console.log("Descending order:", quickSort(numbers, (a, b) => b - a));

// String array sorting example
const words = ["banana", "apple", "cherry", "date"];
console.log("\\nString sorting:");
console.log("Original:", words);
console.log("Sorted:", quickSort(words, (a, b) => a.localeCompare(b)));`,L=document.createElement("div");L.innerHTML=`
<div class="container">
    <h1>Monaco Diff Editor with Accept/Reject/Undo</h1>
    <div class="controls">
      <button id="accept-all">✅ Accept All</button>
      <button id="reject-all">❌ Reject All</button>
    </div>

    <div id="editor-container"></div>
  </div>
  `;document.body.appendChild(L);const y=new V(document.getElementById("editor-container"),N,S);document.getElementById("accept-all").addEventListener("click",()=>{y.acceptAll()});document.getElementById("reject-all").addEventListener("click",()=>{y.rejectAll()});window.editor=y;window.monaco=b;
