try {
    risky
} on error {msg opts} {
    puts "failed: $msg"
} trap {POSIX EACCES} {} {
    puts "no perms"
} finally {
    cleanup
}
