# SQLite Browser Explorer

This project is a lightweight, local-first SQLite explorer built entirely for the browser using TypeScript. 

## Requirements

- **Browser-Only & Local First:** Utilizes the latest browser file access technology (File System Access API & OPFS) to browse, open, and cleanly interact with a local `.sqlite` or `.db` file directly in the web browser without any backend required.
- **Schema & Properties Explorer:** Once loaded, users can seamlessly view all tables and other database system properties.
- **Data Viewer & Query Editor:**
  - Run custom SQL queries.
  - View table data in a clean, simple, and straightforward data grid.
- **Master-Detail Row Editing:**
  - Clicking on any row opens it in a split-screen side panel (sharing screen space, no popups).
  - This side panel allows editing the selected row's data.
  - **Rich JSON Support:** If a column contains JSON, it dynamically opens within a code editor (Monaco Editor) featuring syntax highlighting and formatting, making it incredibly easy to edit and save that JSON directly back to the database.

## Technical Plan

**Core Tech Stack**: React, TypeScript, Vite, Tailwind CSS, SQLite Wasm (OPFS), Monaco Editor.

### 1. Project Setup
- Scaffold a Vite + React + TypeScript project. Add Tailwind CSS for fast and clean styling.

### 2. SQLite Wasm & Browser File Access
- Implement the native browser file picker using `showOpenFilePicker()`.
- Integrate `sqlite-wasm` to mount the loaded file (using OPFS for performant read/writes inside the browser without downloading/uploading the whole file for every small change).

### 3. Database Schema & Navigation Area
- Create a sidebar component to query and list all existing tables (via `sqlite_schema` or `sqlite_master`).
- Display basic system properties and table lists.

### 4. Data Grid & Custom Queries Views
- Build a main content area that dynamically renders a basic HTML table representing row data (simple initial implementation, e.g., `LIMIT 100`).
- Provide an editor section to write and execute custom SQL queries, populating the grid with the dynamic results.

### 5. Master-Detail Side Panel
- Implement row click events in the grid to open a persistent side panel layout (using CSS Grid/Flexbox to share screen space).
- Dynamically render all columns of the clicked row into a form with standard inputs based on data types.

### 6. JSON Editor Integration & Persisting State
- Integrate `@monaco-editor/react` in the side panel to detect, format, and allow editing of JSON string text with built-in validation.
- Implement a "Save" action to execute an `UPDATE` statement over the Wasm DB, and potentially flush the modified bytes back to the user's host file system via the File System Access API.

## Coding Principles

- **DRY (Don't Repeat Yourself):** Avoid logic and UI duplication by extracting shared functionality into utilities or hooks.
- **Small, Composable Components:** UI components should be lean, focused on a single responsibility, and highly reusable.
- **State Management Separation:** 
  - **Local UI State:** Handled directly within the component (e.g., active tab, dropdown open/closed).
  - **Business Logic & Global State:** Encapsulated in React Context Providers and custom hooks (e.g., database connection state, currently selected row).
- **Strict Type Safety:** Leverage TypeScript interfaces and generics everywhere to catch errors at compile-time, especially important when handling dynamic, schema-less data from SQLite.
- **Separation of Concerns:** Keep the SQLite Wasm core logic and File System interactions strictly isolated from React UI code.
- **Performance Mindset:** Use React memoization (`useMemo`, `useCallback`) strategically to prevent expensive re-renders on the data grid. 



