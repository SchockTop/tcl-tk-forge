package require Tk
button .b -text "Click me" -command {exit}
ttk::entry .e -textvariable ::name
pack .b -side top -fill both -expand 1
bind .b <Button-1> {puts clicked}
