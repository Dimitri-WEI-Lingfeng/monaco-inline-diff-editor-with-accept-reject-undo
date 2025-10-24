import * as monaco from "monaco-editor";
import "./index.css";

import { InlineDiffEditor } from "./editor.ts";

// Example content
const oldContent = `/**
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
console.log("Sorted:", quickSort(numbers));`;

const newContent = `/**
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
console.log("Sorted:", quickSort(words, (a, b) => a.localeCompare(b)));`;

const app = document.createElement("div");

app.innerHTML = `
<div class="container">
    <h1>Monaco Diff Editor with Accept/Reject/Undo</h1>
    <div class="controls">
      <button id="accept-all">✅ Accept All</button>
      <button id="reject-all">❌ Reject All</button>
    </div>

    <div id="editor-container"></div>
  </div>
  `;

document.body.appendChild(app);
// Create editor
const editor = new InlineDiffEditor(
  document.getElementById("editor-container")!,
  oldContent,
  newContent
);

// Button events
document.getElementById("accept-all")!.addEventListener("click", () => {
  editor.acceptAll();
});

document.getElementById("reject-all")!.addEventListener("click", () => {
  editor.rejectAll();
});

// Expose globally for debugging
(window as any).editor = editor;
(window as any).monaco = monaco;
