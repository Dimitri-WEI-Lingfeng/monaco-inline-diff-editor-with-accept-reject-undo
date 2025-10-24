import * as monaco from "monaco-editor";
import { diffLines as diffLinesFunction, type Change } from "diff";
import "./editor.css";

export interface DiffLine {
  type: "old" | "new" | "same";
  line: string;
}

export interface DiffBlock {
  startLine: number;
  numRed: number; // Number of deleted lines
  numGreen: number; // Number of added lines
  status: "pending" | "accepted" | "rejected"; // Status of the diff block
  id: string; // Unique identifier
  oldLines: string[]; // Old content of this block (deleted lines)
  newLines: string[]; // New content of this block (added lines)
  oldStartLineInContent: number; // Starting line number in original content
}

/**
 * Convert diff library's Change to our DiffLine format
 */
function convertChangeToDiffLines(change: Change): DiffLine[] {
  const type: DiffLine["type"] = change.added
    ? "new"
    : change.removed
    ? "old"
    : "same";
  const lines = change.value.split("\n");

  // Ignore the last empty line (if any)
  if (lines[lines.length - 1] === "") {
    lines.pop();
  }

  return lines.map((line) => ({ type, line }));
}

/**
 * Compare two contents using Myers diff algorithm
 */
export function calculateDiff(
  oldContent: string,
  newContent: string
): DiffLine[] {
  const changes = diffLinesFunction(oldContent, newContent, {
    ignoreNewlineAtEof: true,
  });

  return changes.flatMap(convertChangeToDiffLines);
}

/**
 * Find diff blocks (consecutive modification areas)
 */
export function findDiffBlocks(diffLines: DiffLine[]): DiffBlock[] {
  const blocks: DiffBlock[] = [];
  let editorLineNumber = 1; // Line number in editor (excluding old lines)
  let oldContentLineNumber = 0; // Line number in original content
  let blockCounter = 0;
  let i = 0;

  while (i < diffLines.length) {
    const line = diffLines[i];

    if (line.type === "old" || line.type === "new") {
      // Start a new diff block
      let blockStartLine = editorLineNumber;
      let oldStartLineInContent = oldContentLineNumber;
      const oldLines: string[] = [];

      // Collect old lines
      while (i < diffLines.length && diffLines[i].type === "old") {
        oldLines.push(diffLines[i].line);
        oldContentLineNumber++;
        i++;
      }

      // Collect new lines
      const newLines: string[] = [];
      while (i < diffLines.length && diffLines[i].type === "new") {
        newLines.push(diffLines[i].line);
        editorLineNumber++;
        i++;
      }

      blocks.push({
        startLine: blockStartLine,
        numRed: oldLines.length,
        numGreen: newLines.length,
        status: "pending",
        id: `diff-block-${blockCounter++}`,
        oldLines,
        newLines,
        oldStartLineInContent,
      });
    } else {
      // type === "same"
      editorLineNumber++;
      oldContentLineNumber++;
      i++;
    }
  }

  return blocks;
}

/**
 * Diff Button Overlay Widget class
 */
class DiffButtonWidget implements monaco.editor.IOverlayWidget {
  private static idCounter = 0;
  private readonly _id: string;
  private readonly _domNode: HTMLDivElement;
  private readonly _lineNumber: number;
  private readonly _editor: monaco.editor.IStandaloneCodeEditor;
  private readonly _index: number;
  private readonly _total: number;
  allowEditorOverflow = true;

  constructor(
    editor: monaco.editor.IStandaloneCodeEditor,
    diffBlock: DiffBlock,
    lineNumber: number,
    index: number,
    total: number,
    onAccept: (blockId: string) => void,
    onReject: (blockId: string) => void,
    onNavigate: (direction: "prev" | "next") => void
  ) {
    this._id = `diff-button-widget-${DiffButtonWidget.idCounter++}`;
    this._editor = editor;
    this._lineNumber = lineNumber;
    this._index = index;
    this._total = total;
    this._domNode = this.createDomNode(
      diffBlock,
      onAccept,
      onReject,
      onNavigate
    );
  }

  private createDomNode(
    diffBlock: DiffBlock,
    onAccept: (blockId: string) => void,
    onReject: (blockId: string) => void,
    onNavigate: (direction: "prev" | "next") => void
  ): HTMLDivElement {
    const container = document.createElement("div");
    container.className =
      "diff-buttons-overlay-widget diff-buttons-overlay-widget-hidden";

    // Create navigation section
    const navContainer = document.createElement("div");
    navContainer.className = "diff-nav-container";

    // Previous button
    const prevButton = document.createElement("button");
    prevButton.textContent = "↑";
    prevButton.className = "diff-nav-button";
    prevButton.title = "Previous change";
    prevButton.disabled = this._index === 0;
    prevButton.addEventListener("click", (e) => {
      e.stopPropagation();
      onNavigate("prev");
    });

    // Index display
    const indexLabel = document.createElement("span");
    indexLabel.className = "diff-index-label";
    indexLabel.textContent = `${this._index + 1}/${this._total}`;

    // Next button
    const nextButton = document.createElement("button");
    nextButton.textContent = "↓";
    nextButton.className = "diff-nav-button";
    nextButton.title = "Next change";
    nextButton.disabled = this._index === this._total - 1;
    nextButton.addEventListener("click", (e) => {
      e.stopPropagation();
      onNavigate("next");
    });

    navContainer.appendChild(prevButton);
    navContainer.appendChild(indexLabel);
    navContainer.appendChild(nextButton);

    // Create accept button
    const acceptButton = document.createElement("button");
    acceptButton.textContent = "✓";
    acceptButton.className = "diff-accept-button";
    acceptButton.title = "Accept this change";
    acceptButton.addEventListener("click", (e) => {
      e.stopPropagation();
      onAccept(diffBlock.id);
    });
    acceptButton.addEventListener("mouseenter", () => {
      acceptButton.style.opacity = "1";
    });
    acceptButton.addEventListener("mouseleave", () => {
      acceptButton.style.opacity = "0.8";
    });

    // Create reject button
    const rejectButton = document.createElement("button");
    rejectButton.textContent = "✗";
    rejectButton.className = "diff-reject-button";
    rejectButton.title = "Reject this change";
    rejectButton.addEventListener("click", (e) => {
      e.stopPropagation();
      onReject(diffBlock.id);
    });
    rejectButton.addEventListener("mouseenter", () => {
      rejectButton.style.opacity = "1";
    });
    rejectButton.addEventListener("mouseleave", () => {
      rejectButton.style.opacity = "0.8";
    });

    container.appendChild(navContainer);
    container.appendChild(acceptButton);
    container.appendChild(rejectButton);

    return container;
  }

  getId(): string {
    return this._id;
  }

  getDomNode(): HTMLElement {
    return this._domNode;
  }

  getPosition(): monaco.editor.IOverlayWidgetPosition | null {
    const layoutInfo = this._editor.getLayoutInfo();
    const lineHeight = this._editor.getOption(
      monaco.editor.EditorOption.lineHeight
    );

    // 获取行的顶部位置（包含 view zones）
    const top = this._editor.getTopForLineNumber(this._lineNumber, true);

    // 获取当前滚动位置
    const scrollTop = this._editor.getScrollTop();

    // 计算按钮位置：在行的下方，减去滚动偏移
    const buttonTop = top + lineHeight - scrollTop;

    // 放置在编辑器右侧
    const buttonLeft = layoutInfo.contentLeft + layoutInfo.contentWidth - 240;

    return {
      preference: {
        top: buttonTop,
        left: buttonLeft,
      },
    };
  }

  /**
   * Show button
   */
  show(): void {
    this.getDomNode().classList.remove("diff-buttons-overlay-widget-hidden");
  }

  /**
   * Hide button
   */
  hide(): void {
    this.getDomNode().classList.add("diff-buttons-overlay-widget-hidden");
  }

  /**
   * Get line number
   */
  getLineNumber(): number {
    return this._lineNumber;
  }
}

/**
 * Create View Zone DOM node
 */
function createViewZoneDom(
  removedLines: string[],
  editor: monaco.editor.IStandaloneCodeEditor
): HTMLDivElement {
  const container = document.createElement("div");
  container.className = "removed-lines-zone-widget";
  container.style.position = "relative";
  container.style.width = "100%";

  // Get editor configuration
  const options = editor.getOptions();
  const lineHeight = options.get(monaco.editor.EditorOption.lineHeight);
  const fontInfo = options.get(monaco.editor.EditorOption.fontInfo);
  const layoutInfo = options.get(monaco.editor.EditorOption.layoutInfo);

  const totalHeight = removedLines.length * lineHeight;
  container.style.height = `${totalHeight}px`;
  container.style.backgroundColor =
    "var(--vscode-diffEditor-removedLineBackground, rgba(255, 0, 0, 0.15))";

  // Create line number area mask (cover line numbers to hide them)
  const lineNumberMask = document.createElement("div");
  lineNumberMask.style.position = "absolute";
  lineNumberMask.style.left = "0";
  lineNumberMask.style.top = "0";
  lineNumberMask.style.width = `${layoutInfo.lineNumbersWidth}px`;
  lineNumberMask.style.height = "100%";
  lineNumberMask.style.backgroundColor =
    "var(--vscode-editorGutter-background, #282c34)";
  lineNumberMask.style.zIndex = "3";
  container.appendChild(lineNumberMask);

  // Create content container
  const contentContainer = document.createElement("div");
  contentContainer.className = "inline-diff-removed-content";
  contentContainer.style.position = "absolute";
  contentContainer.style.left = `${layoutInfo.contentLeft}px`;
  contentContainer.style.top = "0";
  contentContainer.style.fontFamily = fontInfo.fontFamily;
  contentContainer.style.fontSize = `${fontInfo.fontSize}px`;
  contentContainer.style.lineHeight = `${lineHeight}px`;
  contentContainer.style.userSelect = "none";
  contentContainer.style.pointerEvents = "none";
  contentContainer.style.opacity = "0.7";

  // Render each line
  removedLines.forEach((line, index) => {
    const lineDiv = document.createElement("div");
    lineDiv.className = "inline-diff-removed-line";
    lineDiv.style.position = "absolute";
    lineDiv.style.top = `${index * lineHeight}px`;
    lineDiv.style.height = `${lineHeight}px`;
    lineDiv.style.whiteSpace = "pre";
    lineDiv.textContent = line || " "; // Empty line shows a space
    contentContainer.appendChild(lineDiv);
  });

  container.appendChild(contentContainer);

  return container;
}

/**
 * Version history
 */
interface VersionState {
  oldContent: string;
  editorContent: string;
}

/**
 * InlineDiffEditor with View Zones (Cursor-style)
 */
export class InlineDiffEditor {
  private diffLines: DiffLine[] = [];
  private viewZones: string[] = []; // Store view zone IDs
  private overlayWidgets: DiffButtonWidget[] = []; // Store overlay widgets
  private decorationsCollection: monaco.editor.IEditorDecorationsCollection;
  private oldContent: string; // Save baseline version content
  private diffBlocks: DiffBlock[] = []; // Store diff block information
  private blockCounter: number = 0; // Used to generate unique ID

  // Undo/Redo support
  private versionHistory: Map<number, VersionState> = new Map(); // Version history
  private currentVersionId: number = 0; // Current version ID
  private changeListener: monaco.IDisposable | null = null; // Change listener
  private scrollListener: monaco.IDisposable | null = null; // Scroll listener
  private mouseListener: monaco.IDisposable | null = null; // Mouse move listener
  private mouseUpdateTimer: number | null = null; // Mouse move update timer

  public editor: monaco.editor.IStandaloneCodeEditor;

  constructor(
    container: HTMLElement,
    oldContent: string,
    newContent: string,
    options?: monaco.editor.IStandaloneEditorConstructionOptions
  ) {
    // Save baseline version content
    this.oldContent = oldContent;

    // Calculate diff
    this.diffLines = calculateDiff(oldContent, newContent);

    // Create editor (only include non-deleted lines)
    const editorContent = this.diffLines
      .filter((line) => line.type !== "old")
      .map((line) => line.line)
      .join("\n");

    this.editor = monaco.editor.create(container, {
      value: editorContent,
      language: "typescript",
      theme: "vs-dark",
      minimap: { enabled: false },
      scrollBeyondLastLine: true,
      automaticLayout: true,
      lineNumbers: "on",
      glyphMargin: true,
      padding: { top: 0, bottom: 100 },
      ...options,
    });

    // Create decorations collection
    this.decorationsCollection = this.editor.createDecorationsCollection();

    // Save initial version state
    const model = this.editor.getModel();
    if (model) {
      this.currentVersionId = model.getAlternativeVersionId();
      this.saveVersionState(this.currentVersionId);
    }

    // Listen to content changes to support undo/redo
    this.setupChangeListener();

    // Listen to scroll events to update overlay widgets position
    this.setupScrollListener();

    // Listen to mouse move events to show nearest button
    this.setupMouseListener();

    // Apply diff
    this.applyDiff();
  }

  /**
   * Save version state
   */
  private saveVersionState(versionId: number): void {
    // // Deep copy diffBlocks to avoid reference issues
    // const diffBlocksCopy = this.diffBlocks.map(block => ({
    //   ...block,
    //   oldLines: [...block.oldLines],
    //   newLines: [...block.newLines]
    // }));

    this.versionHistory.set(versionId, {
      oldContent: this.oldContent,
      editorContent: this.editor.getValue(),
    });

    // Limit history size to avoid memory overflow
    if (this.versionHistory.size > 100) {
      const firstKey = this.versionHistory.keys().next().value;
      if (firstKey !== undefined) {
        this.versionHistory.delete(firstKey);
      }
    }

    console.log(
      `Saved version state: versionId=${versionId}, history size=${this.versionHistory.size}`
    );
  }

  /**
   * Restore version state
   */
  private restoreVersionState(versionId: number): void {
    const state = this.versionHistory.get(versionId);
    if (!state) {
      console.warn(`Version state not found: versionId=${versionId}`);
      return;
    }

    console.log(`Restoring version state: versionId=${versionId}`);

    // Restore oldContent and diffBlocks
    this.oldContent = state.oldContent;

    this.applyDiff();
  }

  /**
   * Setup scroll listener
   */
  private setupScrollListener(): void {
    this.scrollListener = this.editor.onDidScrollChange(() => {
      // Re-layout all overlay widgets
      this.overlayWidgets.forEach((widget) => {
        this.editor.layoutOverlayWidget(widget);
      });
    });
  }

  /**
   * Setup mouse move listener
   */
  private setupMouseListener(): void {
    this.mouseListener = this.editor.onMouseMove((e) => {
      // Use throttling to avoid too frequent updates
      if (this.mouseUpdateTimer !== null) {
        return;
      }

      this.mouseUpdateTimer = window.setTimeout(() => {
        this.updateWidgetVisibility(e);
        this.mouseUpdateTimer = null;
      }, 50); // 50ms throttling
    });
  }

  /**
   * Update widget visibility, only show the nearest widget in view
   */
  private updateWidgetVisibility(e: monaco.editor.IEditorMouseEvent): void {
    if (this.overlayWidgets.length === 0) return;

    // Get visible range
    const visibleRanges = this.editor.getVisibleRanges();
    if (visibleRanges.length === 0) {
      // If no visible range, hide all buttons
      this.overlayWidgets.forEach((widget) => widget.hide());
      return;
    }

    const visibleStartLine = visibleRanges[0].startLineNumber;
    const visibleEndLine =
      visibleRanges[visibleRanges.length - 1].endLineNumber;

    // Get mouse position
    const position = e.target.position;
    if (!position) {
      // If no position info, mouse might be on widget
      // Check if any widget DOM element is hovered by mouse
      const isMouseOnWidget = this.overlayWidgets.some((widget) => {
        const domNode = widget.getDomNode();
        const rect = domNode.getBoundingClientRect();
        return (
          e.event.posx >= rect.left &&
          e.event.posx <= rect.right &&
          e.event.posy >= rect.top &&
          e.event.posy <= rect.bottom
        );
      });

      // If mouse is on widget, maintain current state
      if (isMouseOnWidget) {
        return;
      }

      // Otherwise hide all buttons
      this.overlayWidgets.forEach((widget) => widget.hide());
      return;
    }

    const mouseLineNumber = position.lineNumber;

    // Find the nearest widget within visible range
    let closestWidget: DiffButtonWidget | null = null;
    let minDistance = Infinity;

    this.overlayWidgets.forEach((widget) => {
      const widgetLine = widget.getLineNumber();

      // Check if within visible range
      if (widgetLine >= visibleStartLine && widgetLine <= visibleEndLine) {
        const distance = Math.abs(widgetLine - mouseLineNumber);
        if (distance < minDistance) {
          minDistance = distance;
          closestWidget = widget;
        }
      }
    });

    if (!closestWidget) {
      // No visible widget found, hide all
      this.overlayWidgets.forEach((widget) => widget.hide());
      return;
    }

    // Update visibility of all widgets
    this.overlayWidgets.forEach((widget) => {
      if (widget === closestWidget) {
        widget.show();
      } else {
        widget.hide();
      }
    });
  }

  /**
   * Setup content change listener
   */
  private setupChangeListener(): void {
    this.changeListener = this.editor.onDidChangeModelContent((e) => {
      console.log("onDidChangeModelContent", e.versionId);
      const model = this.editor.getModel();

      if (!model) return;

      console.log("getAlternativeVersionId", model.getAlternativeVersionId());

      const newVersionId = model.getAlternativeVersionId();
      console.log(
        `Content changed: versionId=${newVersionId}, isUndoing=${e.isUndoing}, isRedoing=${e.isRedoing}`
      );

      // If it's an undo operation
      if (e.isUndoing) {
        console.log("Detected Undo operation");
        this.restoreVersionState(newVersionId);
        this.currentVersionId = newVersionId;
        return;
      }

      // If it's a redo operation
      if (e.isRedoing) {
        console.log("Detected Redo operation");
        this.restoreVersionState(newVersionId);
        this.currentVersionId = newVersionId;
        return;
      }
    });
  }

  /**
   * Calculate diff blocks (calculate only, no rendering)
   */
  private calculateDiffBlocks(): void {
    this.diffBlocks = []; // Reset diff blocks
    this.diffLines = calculateDiff(this.oldContent, this.editor.getValue());

    // Directly iterate diffLines to build diff blocks
    let editorLineNumber = 1; // Current editor line number (excluding old lines)
    let oldContentLineNumber = 0; // Line number in original content
    let i = 0;

    while (i < this.diffLines.length) {
      const line = this.diffLines[i];

      // Encounter old or new line, start processing a diff block
      if (line.type === "old" || line.type === "new") {
        // Collect consecutive old lines
        let blockStartLine = editorLineNumber;
        let oldStartLineInContent = oldContentLineNumber;
        const oldLines: string[] = [];

        while (i < this.diffLines.length && this.diffLines[i].type === "old") {
          oldLines.push(this.diffLines[i].line);
          oldContentLineNumber++;
          i++;
        }

        // Collect consecutive new lines
        const newLines: string[] = [];

        while (i < this.diffLines.length && this.diffLines[i].type === "new") {
          newLines.push(this.diffLines[i].line);
          editorLineNumber++;
          i++;
        }

        // Create diff block
        const diffBlock: DiffBlock = {
          startLine: blockStartLine,
          numRed: oldLines.length,
          numGreen: newLines.length,
          status: "pending",
          id: `diff-block-${this.blockCounter++}`,
          oldLines,
          newLines,
          oldStartLineInContent,
        };
        this.diffBlocks.push(diffBlock);
      } else {
        // Same line
        editorLineNumber++;
        oldContentLineNumber++;
        i++;
      }
    }
  }

  /**
   * Render diff display (based on existing diff blocks)
   */
  private renderDiff(): void {
    this.clearViewZones();
    this.clearOverlayWidgets();

    const decorations: monaco.editor.IModelDeltaDecoration[] = [];

    // Directly iterate diffBlocks
    this.diffBlocks.forEach((diffBlock, blockIndex) => {
      const blockStartLine = diffBlock.startLine;
      const removedLines = diffBlock.oldLines;
      const addedLinesCount = diffBlock.numGreen;

      // Create View Zone (if there are deleted lines)
      if (removedLines.length > 0) {
        // View Zone is inserted after the line before blockStartLine
        // If blockStartLine is 1, insert after line 0 (i.e., at the beginning)
        const afterLineNumber = blockStartLine - 1;

        this.editor.changeViewZones((changeAccessor) => {
          const domNode = createViewZoneDom(removedLines, this.editor);

          const viewZone: monaco.editor.IViewZone = {
            afterLineNumber: afterLineNumber,
            heightInLines: removedLines.length,
            domNode: domNode,
            suppressMouseDown: true,
          };

          const id = changeAccessor.addZone(viewZone);
          this.viewZones.push(id);
        });
      }

      // Add decorations (if there are added lines)
      if (addedLinesCount > 0) {
        const addedLinesStart = blockStartLine;
        const endLine = addedLinesStart + addedLinesCount - 1;

        decorations.push({
          range: new monaco.Range(addedLinesStart, 1, endLine, 1),
          options: {
            isWholeLine: true,
            className: "inline-diff-added-line",
            linesDecorationsClassName: "inline-diff-added-gutter",
          },
        });

        // Create button area below the added lines area
        this.createButtonZone(
          diffBlock,
          endLine,
          blockIndex,
          this.diffBlocks.length
        );
      } else {
        // Even if there are no added lines, show button after deleted lines
        const endLine = blockStartLine - 1;
        if (endLine >= 0) {
          this.createButtonZone(
            diffBlock,
            endLine,
            blockIndex,
            this.diffBlocks.length
          );
        }
      }
    });

    // Apply decorations
    this.decorationsCollection.set(decorations);
  }

  /**
   * Apply diff display (calculate + render)
   */
  private applyDiff(): void {
    this.calculateDiffBlocks();
    this.renderDiff();
    console.log(this.diffBlocks);
  }

  /**
   * Clear all View Zones
   */
  private clearViewZones(): void {
    if (this.viewZones.length > 0) {
      this.editor.changeViewZones((changeAccessor) => {
        this.viewZones.forEach((id) => changeAccessor.removeZone(id));
      });
      this.viewZones = [];
    }
  }

  /**
   * Clear all Overlay Widgets
   */
  private clearOverlayWidgets(): void {
    this.overlayWidgets.forEach((widget) => {
      this.editor.removeOverlayWidget(widget);
    });
    this.overlayWidgets = [];
  }

  /**
   * Create button area (using Overlay Widget)
   */
  private createButtonZone(
    diffBlock: DiffBlock,
    afterLineNumber: number,
    index: number,
    total: number
  ): void {
    const widget = new DiffButtonWidget(
      this.editor,
      diffBlock,
      afterLineNumber,
      index,
      total,
      (blockId) => this.acceptDiffBlock(blockId),
      (blockId) => this.rejectDiffBlock(blockId),
      (direction) => this.navigateToDiffBlock(index, direction)
    );

    this.editor.addOverlayWidget(widget);
    this.overlayWidgets.push(widget);
  }

  /**
   * Navigate to specified diff block
   */
  private navigateToDiffBlock(
    currentIndex: number,
    direction: "prev" | "next"
  ): void {
    const targetIndex =
      direction === "prev" ? currentIndex - 1 : currentIndex + 1;

    if (targetIndex < 0 || targetIndex >= this.diffBlocks.length) {
      return;
    }

    const targetBlock = this.diffBlocks[targetIndex];
    if (!targetBlock) {
      return;
    }

    // Scroll to target line and center display
    console.log(targetBlock.startLine);
    this.editor.revealLineNearTop(targetBlock.startLine, monaco.editor.ScrollType.Smooth);
  }

  /**
   * Clear all decorations and View Zones
   */
  public clearAllDecorations(): void {
    this.decorationsCollection.clear();
    this.clearViewZones();
    this.clearOverlayWidgets();
  }

  /**
   * Accept single diff block
   * Accept change: merge the block's new content into oldContent
   */
  private acceptDiffBlock(
    blockId: string,
    notApplyDiff: boolean = false
  ): void {
    const block = this.diffBlocks.find((b) => b.id === blockId);

    if (!block) return;

    // this.editor.pushUndoStop()

    // Update oldContent: replace the block's old content with new content
    const oldContentLines = this.oldContent.split("\n");
    oldContentLines.splice(
      block.oldStartLineInContent,
      block.numRed,
      ...block.newLines
    );
    this.oldContent = oldContentLines.join("\n");
    this.editor.executeEdits("accept-diff", [
      {
        range: new monaco.Range(
          block.startLine,
          1,
          block.startLine + block.numGreen,
          1
        ),
        text: block.newLines.map((line) => line + "\n").join(""),
      },
    ]);

    if (!notApplyDiff) {
      this.applyDiff();
    }

    // 保存当前状态到版本历史
    const model = this.editor.getModel();
    if (model) {
      this.currentVersionId = model.getAlternativeVersionId();
      this.saveVersionState(this.currentVersionId);
    }

    console.log(`Accepted diff block: ${blockId}`);
  }

  /**
   * Reject single diff block
   * Reject change: restore the block's content in editor to oldContent
   */
  private rejectDiffBlock(blockId: string): void {
    const block = this.diffBlocks.find((b) => b.id === blockId);
    if (!block) return;

    // Update editor content: replace the block's new content with old content
    const model = this.editor.getModel();
    if (!model) return;

    // Calculate the range to replace
    const startLine = block.startLine;
    const endLine = block.startLine + block.numGreen - 1;

    // If there is new content, delete them
    if (block.numGreen > 0) {
      const range = new monaco.Range(startLine, 1, endLine + 1, 1);
      const oldText =
        block.oldLines.join("\n") + (block.oldLines.length > 0 ? "\n" : "");

      this.editor.pushUndoStop();
      this.editor.executeEdits("reject-diff", [
        {
          range: range,
          text: oldText,
        },
      ]);
      this.editor.pushUndoStop();
    }

    // Wait for editing to complete before proceeding with subsequent operations
    setTimeout(() => {
      this.applyDiff();

      // 保存当前状态到版本历史
      const model = this.editor.getModel();
      if (model) {
        this.currentVersionId = model.getAlternativeVersionId();
        this.saveVersionState(this.currentVersionId);
      }

      console.log(`Rejected diff block: ${blockId}`);
    }, 0);
  }

  /**
   * Get all diff blocks
   */
  public getDiffBlocks(): DiffBlock[] {
    return this.diffBlocks;
  }

  /**
   * Accept all changes
   */
  public acceptAll(): void {
    const newContent = this.editor.getValue();
    this.oldContent = newContent;
    this.editor.executeEdits("accept-diff", [
      {
        range: new monaco.Range(
          0,
          1,
          (this.editor.getModel()?.getLineCount() || 0) + 1,
          1
        ),
        text: newContent,
      },
    ]);

    this.applyDiff();

    // save version state
    const model = this.editor.getModel();
    if (model) {
      this.currentVersionId = model.getAlternativeVersionId();
      this.saveVersionState(this.currentVersionId);
    }
  }

  /**
   * Reject all changes
   */
  public rejectAll(): void {
    this.editor.pushUndoStop();
    this.editor.executeEdits("reject-diff", [
      {
        range: new monaco.Range(
          0,
          1,
          (this.editor.getModel()?.getLineCount() || 0) + 1,
          1
        ),
        text: this.oldContent,
      },
    ]);
    this.editor.pushUndoStop();

    this.applyDiff();

    // save version state
    const model = this.editor.getModel();
    if (model) {
      this.currentVersionId = model.getAlternativeVersionId();
      this.saveVersionState(this.currentVersionId);
    }
  }

  /**
   * Get baseline version content
   */
  public getOldContent(): string {
    return this.oldContent;
  }

  /**
   * Get editor instance
   */
  public getEditor(): monaco.editor.IStandaloneCodeEditor {
    return this.editor;
  }

  /**
   * Get current editor content
   */
  public getValue(): string {
    return this.editor.getValue();
  }

  /**
   * Set editor content
   */
  public setValue(value: string): void {
    this.editor.setValue(value);
  }

  /**
   * Get content in specified range
   */
  public getValueInRange(range: monaco.IRange): string {
    return this.editor.getModel()?.getValueInRange(range) || "";
  }

  /**
   * Insert text at specified position
   */
  public insertText(text: string, position?: monaco.IPosition): void {
    if (position) {
      this.editor.executeEdits("insert-text", [
        {
          range: new monaco.Range(
            position.lineNumber,
            position.column,
            position.lineNumber,
            position.column
          ),
          text: text,
          forceMoveMarkers: true,
        },
      ]);
    } else {
      const currentPosition = this.editor.getPosition();
      if (currentPosition) {
        this.editor.executeEdits("insert-text", [
          {
            range: new monaco.Range(
              currentPosition.lineNumber,
              currentPosition.column,
              currentPosition.lineNumber,
              currentPosition.column
            ),
            text: text,
            forceMoveMarkers: true,
          },
        ]);
      }
    }
  }

  /**
   * Replace content in specified range
   */
  public replaceText(range: monaco.IRange, text: string): void {
    this.editor.executeEdits("replace-text", [
      {
        range: range,
        text: text,
        forceMoveMarkers: true,
      },
    ]);
  }

  /**
   * Get current cursor position
   */
  public getPosition(): monaco.Position | null {
    return this.editor.getPosition();
  }

  /**
   * Set cursor position
   */
  public setPosition(position: monaco.IPosition): void {
    this.editor.setPosition(position);
  }

  /**
   * Get selected text
   */
  public getSelectedText(): string {
    const selection = this.editor.getSelection();
    if (selection) {
      return this.getValueInRange(selection);
    }
    return "";
  }

  /**
   * Set selection range
   */
  public setSelection(range: monaco.IRange): void {
    this.editor.setSelection(range);
  }

  /**
   * Get model instance
   */
  public getModel(): monaco.editor.ITextModel | null {
    return this.editor.getModel();
  }

  /**
   * Add decorations
   */
  public addDecorations(
    decorations: monaco.editor.IModelDeltaDecoration[]
  ): void {
    this.decorationsCollection.set(decorations);
  }

  /**
   * Get content of specified line
   */
  public getLineContent(lineNumber: number): string {
    return this.editor.getModel()?.getLineContent(lineNumber) || "";
  }

  /**
   * Get total line count
   */
  public getLineCount(): number {
    return this.editor.getModel()?.getLineCount() || 0;
  }

  /**
   * Focus editor
   */
  public focus(): void {
    this.editor.focus();
  }

  /**
   * Scroll to specified position
   */
  public revealPosition(position: monaco.IPosition): void {
    this.editor.revealPosition(position);
  }

  /**
   * Scroll to specified line
   */
  public revealLine(lineNumber: number): void {
    this.editor.revealLine(lineNumber);
  }

  /**
   * Execute edit operation
   */
  public executeEdits(
    source: string,
    edits: monaco.editor.IIdentifiedSingleEditOperation[]
  ): void {
    this.editor.executeEdits(source, edits);
  }

  /**
   * Get editor options
   */
  public getOptions(): any {
    return this.editor.getOptions();
  }

  /**
   * Update editor options
   */
  public updateOptions(options: any): void {
    this.editor.updateOptions(options);
  }

  /**
   * Listen to content changes
   */
  public onDidChangeModelContent(
    callback: (e: monaco.editor.IModelContentChangedEvent) => void
  ): monaco.IDisposable {
    return this.editor.onDidChangeModelContent(callback);
  }

  /**
   * Listen to cursor position changes
   */
  public onDidChangeCursorPosition(
    callback: (e: monaco.editor.ICursorPositionChangedEvent) => void
  ): monaco.IDisposable {
    return this.editor.onDidChangeCursorPosition(callback);
  }

  /**
   * Listen to selection changes
   */
  public onDidChangeCursorSelection(
    callback: (e: monaco.editor.ICursorSelectionChangedEvent) => void
  ): monaco.IDisposable {
    return this.editor.onDidChangeCursorSelection(callback);
  }

  /**
   * Get selection range
   */
  public getSelection(): monaco.Selection | null {
    return this.editor.getSelection();
  }

  /**
   * Convert edit to diff display
   * Apply new text in specified range and display in diff format
   */
  public editToDiff(range: monaco.IRange, newText: string): void {
    // Get current editor content as new baseline (oldContent)
    const currentContent = this.editor.getValue();

    // Create modified content
    const model = this.editor.getModel();
    if (!model) return;

    // Calculate complete modified content
    const lines = currentContent.split("\n");
    const startLine = range.startLineNumber - 1;
    const endLine = range.endLineNumber - 1;
    const startCol = range.startColumn - 1;
    const endCol = range.endColumn - 1;

    // Build new content
    let modifiedContent = "";

    // Add content before range
    for (let i = 0; i < startLine; i++) {
      modifiedContent += lines[i] + "\n";
    }

    // Add first half of start line
    if (startLine < lines.length) {
      modifiedContent += lines[startLine].substring(0, startCol);
    }

    // Add new text
    modifiedContent += newText;

    // Add second half of end line
    if (endLine < lines.length) {
      modifiedContent += lines[endLine].substring(endCol);

      // If not the last line, add newline
      if (endLine < lines.length - 1) {
        modifiedContent += "\n";
      }
    }

    // Add content after range
    for (let i = endLine + 1; i < lines.length; i++) {
      modifiedContent += lines[i];
      if (i < lines.length - 1) {
        modifiedContent += "\n";
      }
    }

    // // Update baseline content to current content
    // this.oldContent = currentContent;

    // Recalculate diff
    const diffLines = calculateDiff(currentContent, modifiedContent);

    // Update editor content to modified content (only include non-deleted lines)
    const editorContent = diffLines
      .filter((line) => line.type !== "old")
      .map((line) => line.line)
      .join("\n");

    this.editor.setValue(editorContent);

    // Recalculate and render diff blocks
    this.blockCounter = 0;
    this.applyDiff();

    console.log(
      `Created diff display, range: ${range.startLineNumber}:${range.startColumn}-${range.endLineNumber}:${range.endColumn}`
    );
  }

  /**
   * Get current version ID
   */
  public getCurrentVersionId(): number {
    return this.currentVersionId;
  }

  /**
   * Get version history size
   */
  public getVersionHistorySize(): number {
    return this.versionHistory.size;
  }

  /**
   * Get version history info (for debugging)
   */
  public getVersionHistoryInfo(): Array<{
    versionId: number;
    oldContent: string;
  }> {
    const info: Array<{ versionId: number; oldContent: string }> = [];
    this.versionHistory.forEach((state, versionId) => {
      info.push({
        versionId,
        oldContent: state.oldContent.substring(0, 100) + "...", // Only show first 100 characters
      });
    });
    return info;
  }

  /**
   * Dispose editor
   */
  public dispose(): void {
    // Clean up listeners
    if (this.changeListener) {
      this.changeListener.dispose();
      this.changeListener = null;
    }

    if (this.scrollListener) {
      this.scrollListener.dispose();
      this.scrollListener = null;
    }

    if (this.mouseListener) {
      this.mouseListener.dispose();
      this.mouseListener = null;
    }

    // Clean up timer
    if (this.mouseUpdateTimer !== null) {
      window.clearTimeout(this.mouseUpdateTimer);
      this.mouseUpdateTimer = null;
    }

    // Clean up version history
    this.versionHistory.clear();

    this.clearViewZones();
    this.clearOverlayWidgets();
    this.decorationsCollection.clear();
    this.editor.dispose();
  }
}
