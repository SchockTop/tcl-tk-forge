// Static catalogue of Tcl/Tk built-in commands.
//
// Each entry has a short summary and a manpage path. The hover and completion
// providers render these; the manpageBase setting chooses which Tcl version
// to link against. Coverage is intentionally partial for v0.1 — roughly the
// 80 most-used commands plus core Tk widgets and geometry managers.

export interface BuiltinDoc {
  name: string;
  signature: string;
  summary: string;
  /** Relative manpage path, e.g. `TclCmd/set.htm`. Joined with tclTkForge.manpageBase. */
  manpage: string;
  category: "control" | "data" | "io" | "proc" | "namespace" | "tk" | "expr" | "meta";
}

export const BUILTINS: BuiltinDoc[] = [
  // -- Control flow -----------------------------------------------------------
  { name: "if",       signature: "if expr1 ?then? body1 ?elseif expr2 ?then? body2? ... ?else? ?bodyN?", summary: "Conditional execution.", manpage: "TclCmd/if.htm", category: "control" },
  { name: "while",    signature: "while test body", summary: "Execute body while test is true.", manpage: "TclCmd/while.htm", category: "control" },
  { name: "for",      signature: "for start test next body", summary: "C-style for loop.", manpage: "TclCmd/for.htm", category: "control" },
  { name: "foreach",  signature: "foreach varname list body | foreach varlist1 list1 ?varlist2 list2 ...? body", summary: "Iterate over list elements.", manpage: "TclCmd/foreach.htm", category: "control" },
  { name: "switch",   signature: "switch ?options? string pattern body ?pattern body ...? ?default body?", summary: "Pattern-based dispatch.", manpage: "TclCmd/switch.htm", category: "control" },
  { name: "break",    signature: "break", summary: "Exit innermost loop.", manpage: "TclCmd/break.htm", category: "control" },
  { name: "continue", signature: "continue", summary: "Skip to next loop iteration.", manpage: "TclCmd/continue.htm", category: "control" },
  { name: "return",   signature: "return ?-option value...? ?result?", summary: "Return from a procedure.", manpage: "TclCmd/return.htm", category: "control" },
  { name: "try",      signature: "try body ?handler...? ?finally script?", summary: "Structured exception handling.", manpage: "TclCmd/try.htm", category: "control" },
  { name: "catch",    signature: "catch script ?resultVarName? ?optionsVarName?", summary: "Catch and suppress errors.", manpage: "TclCmd/catch.htm", category: "control" },
  { name: "throw",    signature: "throw type message", summary: "Raise a structured error.", manpage: "TclCmd/throw.htm", category: "control" },
  { name: "error",    signature: "error message ?info? ?code?", summary: "Raise an error.", manpage: "TclCmd/error.htm", category: "control" },

  // -- Procedure / namespace --------------------------------------------------
  { name: "proc",     signature: "proc name args body", summary: "Define a procedure.", manpage: "TclCmd/proc.htm", category: "proc" },
  { name: "apply",    signature: "apply func ?arg1 arg2 ...?", summary: "Apply an anonymous function.", manpage: "TclCmd/apply.htm", category: "proc" },
  { name: "uplevel",  signature: "uplevel ?level? arg ?arg ...?", summary: "Evaluate script in a caller's stack frame.", manpage: "TclCmd/uplevel.htm", category: "proc" },
  { name: "upvar",    signature: "upvar ?level? otherVar1 myVar1 ...", summary: "Link a variable from another scope.", manpage: "TclCmd/upvar.htm", category: "proc" },
  { name: "global",   signature: "global varname ?varname ...?", summary: "Link global variables into current scope.", manpage: "TclCmd/global.htm", category: "proc" },
  { name: "variable", signature: "variable name ?value? ?name ?value?...?", summary: "Declare namespace variables.", manpage: "TclCmd/variable.htm", category: "namespace" },
  { name: "namespace",signature: "namespace subcommand ?arg ...?", summary: "Manage command/variable namespaces.", manpage: "TclCmd/namespace.htm", category: "namespace" },

  // -- Data ------------------------------------------------------------------
  { name: "set",      signature: "set varName ?newValue?", summary: "Read or write a variable.", manpage: "TclCmd/set.htm", category: "data" },
  { name: "unset",    signature: "unset ?-nocomplain? ?--? ?name name ...?", summary: "Delete variables.", manpage: "TclCmd/unset.htm", category: "data" },
  { name: "incr",     signature: "incr varName ?increment?", summary: "Increment an integer variable.", manpage: "TclCmd/incr.htm", category: "data" },
  { name: "append",   signature: "append varName ?value value ...?", summary: "Append to a variable's value.", manpage: "TclCmd/append.htm", category: "data" },
  { name: "list",     signature: "list ?arg arg ...?", summary: "Build a Tcl list.", manpage: "TclCmd/list.htm", category: "data" },
  { name: "lappend",  signature: "lappend varName ?value value ...?", summary: "Append to a list.", manpage: "TclCmd/lappend.htm", category: "data" },
  { name: "lindex",   signature: "lindex list ?index ...?", summary: "Get list element by index.", manpage: "TclCmd/lindex.htm", category: "data" },
  { name: "llength",  signature: "llength list", summary: "Return list length.", manpage: "TclCmd/llength.htm", category: "data" },
  { name: "linsert",  signature: "linsert list index ?element element ...?", summary: "Insert elements into a list.", manpage: "TclCmd/linsert.htm", category: "data" },
  { name: "lrange",   signature: "lrange list first last", summary: "Extract a sub-range of a list.", manpage: "TclCmd/lrange.htm", category: "data" },
  { name: "lreplace", signature: "lreplace list first last ?element element ...?", summary: "Replace list elements.", manpage: "TclCmd/lreplace.htm", category: "data" },
  { name: "lset",     signature: "lset varName ?index ...? newValue", summary: "Set a list element in-place.", manpage: "TclCmd/lset.htm", category: "data" },
  { name: "lsort",    signature: "lsort ?options? list", summary: "Sort a list.", manpage: "TclCmd/lsort.htm", category: "data" },
  { name: "lsearch",  signature: "lsearch ?options? list pattern", summary: "Search a list for a pattern.", manpage: "TclCmd/lsearch.htm", category: "data" },
  { name: "lmap",     signature: "lmap varList list ?varList list ...? body", summary: "Map a body over list elements.", manpage: "TclCmd/lmap.htm", category: "data" },
  { name: "lassign",  signature: "lassign list ?varName ...?", summary: "Assign list elements to named variables.", manpage: "TclCmd/lassign.htm", category: "data" },
  { name: "lreverse", signature: "lreverse list", summary: "Reverse a list.", manpage: "TclCmd/lreverse.htm", category: "data" },
  { name: "lrepeat",  signature: "lrepeat count ?element element ...?", summary: "Build a list by repeating elements.", manpage: "TclCmd/lrepeat.htm", category: "data" },
  { name: "lseq",     signature: "lseq start ?stop? ?step?", summary: "Generate a numeric sequence (Tcl 8.7+/9.0).", manpage: "TclCmd/lseq.htm", category: "data" },
  { name: "concat",   signature: "concat ?arg ...?", summary: "Concatenate lists.", manpage: "TclCmd/concat.htm", category: "data" },
  { name: "join",     signature: "join list ?joinString?", summary: "Join list elements with a separator.", manpage: "TclCmd/join.htm", category: "data" },
  { name: "split",    signature: "split string ?splitChars?", summary: "Split a string into a list.", manpage: "TclCmd/split.htm", category: "data" },
  { name: "string",   signature: "string subcommand ?arg ...?", summary: "String manipulation.", manpage: "TclCmd/string.htm", category: "data" },
  { name: "format",   signature: "format formatString ?arg arg ...?", summary: "sprintf-style formatting.", manpage: "TclCmd/format.htm", category: "data" },
  { name: "scan",     signature: "scan string format ?varName ...?", summary: "sscanf-style parsing.", manpage: "TclCmd/scan.htm", category: "data" },
  { name: "regexp",   signature: "regexp ?options? exp string ?matchVar ...?", summary: "Regular expression match.", manpage: "TclCmd/regexp.htm", category: "data" },
  { name: "regsub",   signature: "regsub ?options? exp string subSpec ?varName?", summary: "Regular expression substitution.", manpage: "TclCmd/regsub.htm", category: "data" },
  { name: "dict",     signature: "dict subcommand ?arg ...?", summary: "Dictionary operations.", manpage: "TclCmd/dict.htm", category: "data" },
  { name: "array",    signature: "array subcommand arrayName ?arg ...?", summary: "Associative array operations.", manpage: "TclCmd/array.htm", category: "data" },
  { name: "expr",     signature: "expr arg ?arg arg ...?", summary: "Evaluate a math/logic expression.", manpage: "TclCmd/expr.htm", category: "expr" },
  { name: "subst",    signature: "subst ?-nobackslashes? ?-nocommands? ?-novariables? string", summary: "Perform substitutions on a string.", manpage: "TclCmd/subst.htm", category: "data" },

  // -- I/O -------------------------------------------------------------------
  { name: "puts",     signature: "puts ?-nonewline? ?channelId? string", summary: "Write to a channel (default stdout).", manpage: "TclCmd/puts.htm", category: "io" },
  { name: "gets",     signature: "gets channelId ?varName?", summary: "Read a line from a channel.", manpage: "TclCmd/gets.htm", category: "io" },
  { name: "read",     signature: "read ?-nonewline? channelId | read channelId numChars", summary: "Read from a channel.", manpage: "TclCmd/read.htm", category: "io" },
  { name: "open",     signature: "open fileName ?access? ?permissions?", summary: "Open a file or pipeline.", manpage: "TclCmd/open.htm", category: "io" },
  { name: "close",    signature: "close channelId ?direction?", summary: "Close a channel.", manpage: "TclCmd/close.htm", category: "io" },
  { name: "flush",    signature: "flush channelId", summary: "Flush buffered output.", manpage: "TclCmd/flush.htm", category: "io" },
  { name: "eof",      signature: "eof channelId", summary: "Test end-of-file on a channel.", manpage: "TclCmd/eof.htm", category: "io" },
  { name: "socket",   signature: "socket ?options? host port | socket -server cmd ?options? port", summary: "Open a TCP socket.", manpage: "TclCmd/socket.htm", category: "io" },
  { name: "exec",     signature: "exec ?switches? arg ?arg ...?", summary: "Run an external command.", manpage: "TclCmd/exec.htm", category: "io" },
  { name: "glob",     signature: "glob ?switches? ?pattern ...?", summary: "Filename pattern matching.", manpage: "TclCmd/glob.htm", category: "io" },
  { name: "file",     signature: "file subcommand name ?arg ...?", summary: "File and path operations.", manpage: "TclCmd/file.htm", category: "io" },
  { name: "cd",       signature: "cd ?dirName?", summary: "Change working directory.", manpage: "TclCmd/cd.htm", category: "io" },
  { name: "pwd",      signature: "pwd", summary: "Get working directory.", manpage: "TclCmd/pwd.htm", category: "io" },
  { name: "source",   signature: "source ?-encoding name? fileName", summary: "Evaluate a script file.", manpage: "TclCmd/source.htm", category: "meta" },

  // -- Meta ------------------------------------------------------------------
  { name: "package",  signature: "package subcommand ?arg ...?", summary: "Package loading and versioning.", manpage: "TclCmd/package.htm", category: "meta" },
  { name: "info",     signature: "info subcommand ?arg ...?", summary: "Introspection on the interpreter.", manpage: "TclCmd/info.htm", category: "meta" },
  { name: "eval",     signature: "eval arg ?arg ...?", summary: "Evaluate arguments as a Tcl script.", manpage: "TclCmd/eval.htm", category: "meta" },
  { name: "interp",   signature: "interp subcommand ?arg ...?", summary: "Create/control slave interpreters.", manpage: "TclCmd/interp.htm", category: "meta" },
  { name: "after",    signature: "after ms ?script script ...?", summary: "Delay or schedule.", manpage: "TclCmd/after.htm", category: "meta" },
  { name: "update",   signature: "update ?idletasks?", summary: "Process pending events.", manpage: "TclCmd/update.htm", category: "meta" },
  { name: "vwait",    signature: "vwait varName", summary: "Wait until a variable changes.", manpage: "TclCmd/vwait.htm", category: "meta" },
  { name: "rename",   signature: "rename oldName newName", summary: "Rename or remove a command.", manpage: "TclCmd/rename.htm", category: "meta" },
  { name: "clock",    signature: "clock subcommand ?arg ...?", summary: "Date and time operations.", manpage: "TclCmd/clock.htm", category: "meta" },
  { name: "time",     signature: "time script ?count?", summary: "Measure script execution time.", manpage: "TclCmd/time.htm", category: "meta" },

  // -- Tk core widgets --------------------------------------------------------
  { name: "button",       signature: "button pathName ?options?", summary: "Create a push button.", manpage: "TkCmd/button.htm", category: "tk" },
  { name: "label",        signature: "label pathName ?options?", summary: "Create a label widget.", manpage: "TkCmd/label.htm", category: "tk" },
  { name: "entry",        signature: "entry pathName ?options?", summary: "Create a single-line text entry.", manpage: "TkCmd/entry.htm", category: "tk" },
  { name: "frame",        signature: "frame pathName ?options?", summary: "Create a container frame.", manpage: "TkCmd/frame.htm", category: "tk" },
  { name: "toplevel",     signature: "toplevel pathName ?options?", summary: "Create a top-level window.", manpage: "TkCmd/toplevel.htm", category: "tk" },
  { name: "text",         signature: "text pathName ?options?", summary: "Create a multi-line text widget.", manpage: "TkCmd/text.htm", category: "tk" },
  { name: "canvas",       signature: "canvas pathName ?options?", summary: "Create a canvas widget.", manpage: "TkCmd/canvas.htm", category: "tk" },
  { name: "listbox",      signature: "listbox pathName ?options?", summary: "Create a listbox widget.", manpage: "TkCmd/listbox.htm", category: "tk" },
  { name: "menu",         signature: "menu pathName ?options?", summary: "Create a menu widget.", manpage: "TkCmd/menu.htm", category: "tk" },
  { name: "checkbutton",  signature: "checkbutton pathName ?options?", summary: "Create a checkbox.", manpage: "TkCmd/checkbutton.htm", category: "tk" },
  { name: "radiobutton",  signature: "radiobutton pathName ?options?", summary: "Create a radio button.", manpage: "TkCmd/radiobutton.htm", category: "tk" },
  { name: "scale",        signature: "scale pathName ?options?", summary: "Create a slider widget.", manpage: "TkCmd/scale.htm", category: "tk" },
  { name: "scrollbar",    signature: "scrollbar pathName ?options?", summary: "Create a scrollbar.", manpage: "TkCmd/scrollbar.htm", category: "tk" },
  { name: "spinbox",      signature: "spinbox pathName ?options?", summary: "Create a spinbox widget.", manpage: "TkCmd/spinbox.htm", category: "tk" },
  { name: "labelframe",   signature: "labelframe pathName ?options?", summary: "Create a labeled container frame.", manpage: "TkCmd/labelframe.htm", category: "tk" },
  { name: "panedwindow",  signature: "panedwindow pathName ?options?", summary: "Create a paned window.", manpage: "TkCmd/panedwindow.htm", category: "tk" },

  // -- Tk ttk widgets ---------------------------------------------------------
  { name: "ttk::button",      signature: "ttk::button pathName ?options?", summary: "Themed push button.", manpage: "TkCmd/ttk_button.htm", category: "tk" },
  { name: "ttk::label",       signature: "ttk::label pathName ?options?", summary: "Themed label.", manpage: "TkCmd/ttk_label.htm", category: "tk" },
  { name: "ttk::entry",       signature: "ttk::entry pathName ?options?", summary: "Themed entry.", manpage: "TkCmd/ttk_entry.htm", category: "tk" },
  { name: "ttk::frame",       signature: "ttk::frame pathName ?options?", summary: "Themed frame.", manpage: "TkCmd/ttk_frame.htm", category: "tk" },
  { name: "ttk::checkbutton", signature: "ttk::checkbutton pathName ?options?", summary: "Themed checkbox.", manpage: "TkCmd/ttk_checkbutton.htm", category: "tk" },
  { name: "ttk::combobox",    signature: "ttk::combobox pathName ?options?", summary: "Themed combobox.", manpage: "TkCmd/ttk_combobox.htm", category: "tk" },
  { name: "ttk::notebook",    signature: "ttk::notebook pathName ?options?", summary: "Themed tabbed notebook.", manpage: "TkCmd/ttk_notebook.htm", category: "tk" },
  { name: "ttk::progressbar", signature: "ttk::progressbar pathName ?options?", summary: "Themed progress bar.", manpage: "TkCmd/ttk_progressbar.htm", category: "tk" },
  { name: "ttk::treeview",    signature: "ttk::treeview pathName ?options?", summary: "Themed tree / table view.", manpage: "TkCmd/ttk_treeview.htm", category: "tk" },
  { name: "ttk::separator",   signature: "ttk::separator pathName ?options?", summary: "Themed separator line.", manpage: "TkCmd/ttk_separator.htm", category: "tk" },
  { name: "ttk::scale",       signature: "ttk::scale pathName ?options?", summary: "Themed slider.", manpage: "TkCmd/ttk_scale.htm", category: "tk" },

  // -- Tk geometry managers and support --------------------------------------
  { name: "pack",     signature: "pack slaveWindow ?slave ...? ?options?", summary: "Pack geometry manager.", manpage: "TkCmd/pack.htm", category: "tk" },
  { name: "grid",     signature: "grid slaveWindow ?slave ...? ?options?", summary: "Grid geometry manager.", manpage: "TkCmd/grid.htm", category: "tk" },
  { name: "place",    signature: "place slaveWindow ?options?", summary: "Place geometry manager.", manpage: "TkCmd/place.htm", category: "tk" },
  { name: "bind",     signature: "bind tag ?sequence? ?script?", summary: "Bind an event to a script.", manpage: "TkCmd/bind.htm", category: "tk" },
  { name: "wm",       signature: "wm subcommand window ?arg ...?", summary: "Window manager interaction.", manpage: "TkCmd/wm.htm", category: "tk" },
  { name: "winfo",    signature: "winfo subcommand ?arg ...?", summary: "Information about windows.", manpage: "TkCmd/winfo.htm", category: "tk" },
  { name: "focus",    signature: "focus ?window? | focus -force window | focus -lastfor window", summary: "Manage keyboard focus.", manpage: "TkCmd/focus.htm", category: "tk" },
  { name: "destroy",  signature: "destroy ?window window ...?", summary: "Destroy one or more windows.", manpage: "TkCmd/destroy.htm", category: "tk" },
  { name: "event",    signature: "event subcommand ?arg ...?", summary: "Generate and define virtual events.", manpage: "TkCmd/event.htm", category: "tk" },
  { name: "clipboard",signature: "clipboard subcommand ?arg ...?", summary: "X selection / clipboard access.", manpage: "TkCmd/clipboard.htm", category: "tk" },
  { name: "image",    signature: "image subcommand ?arg ...?", summary: "Create and manage images.", manpage: "TkCmd/image.htm", category: "tk" },
  { name: "font",     signature: "font subcommand ?arg ...?", summary: "Font description and measurement.", manpage: "TkCmd/font.htm", category: "tk" },
];

export const BUILTIN_NAMES = new Set(BUILTINS.map((b) => b.name));

const BUILTIN_MAP = new Map<string, BuiltinDoc>(BUILTINS.map((b) => [b.name, b]));

export function lookupBuiltin(name: string): BuiltinDoc | undefined {
  return BUILTIN_MAP.get(name);
}

// Common option flags — used by the completion provider when the caret is
// positioned after a widget or a geometry-manager command. Keyed by command
// name; falls back to `*` for generic options.
export const OPTION_FLAGS: Record<string, string[]> = {
  button: ["-text", "-textvariable", "-command", "-image", "-state", "-width", "-height", "-padx", "-pady", "-relief", "-bg", "-fg", "-font", "-anchor", "-justify", "-cursor", "-takefocus", "-default", "-compound"],
  label: ["-text", "-textvariable", "-image", "-bitmap", "-width", "-height", "-padx", "-pady", "-relief", "-bg", "-fg", "-font", "-anchor", "-justify", "-wraplength", "-compound"],
  entry: ["-textvariable", "-width", "-show", "-state", "-validate", "-validatecommand", "-invalidcommand", "-font", "-fg", "-bg", "-relief", "-justify", "-cursor", "-exportselection"],
  frame: ["-bg", "-width", "-height", "-padx", "-pady", "-relief", "-borderwidth", "-cursor", "-class", "-colormap", "-container"],
  toplevel: ["-bg", "-width", "-height", "-padx", "-pady", "-relief", "-borderwidth", "-cursor", "-class", "-colormap", "-container", "-menu", "-screen"],
  pack: ["-side", "-fill", "-expand", "-padx", "-pady", "-ipadx", "-ipady", "-anchor", "-before", "-after", "-in"],
  grid: ["-row", "-column", "-rowspan", "-columnspan", "-sticky", "-padx", "-pady", "-ipadx", "-ipady", "-in"],
  place: ["-x", "-y", "-relx", "-rely", "-width", "-height", "-relwidth", "-relheight", "-anchor", "-bordermode", "-in"],
  "package require": ["-exact"],
  "*": ["-bg", "-fg", "-font", "-relief", "-padx", "-pady", "-width", "-height", "-cursor", "-state"],
};
