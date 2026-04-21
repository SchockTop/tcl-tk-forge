package provide myapp 1.0
package require Tcl 8.6
package require Tk

source lib/utils.tcl

namespace eval ::myapp {
    variable state 0
    variable config {}

    proc init {args} {
        variable state
        set state 1
    }

    proc shutdown {} {
        variable state
        set state 0
    }

    namespace eval ui {
        proc build {root} {
            button $root.ok -text OK -command ::myapp::init
            pack $root.ok
        }
    }
}

proc ::main {} {
    ::myapp::init
    ::myapp::ui::build .
}
