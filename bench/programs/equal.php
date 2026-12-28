<?php
function say($b) { return $b ? 'yes' : 'no'; }
while (($line = fgets(STDIN)) !== false) {
  list($stored, $sent) = json_decode($line);
  try { $safe = say(@hash_equals($stored, $sent)); if (!is_string($sent)) $safe = PHP_VERSION_ID < 80000 ? 'error' : $safe; } catch (TypeError $e) { $safe = 'error'; }
  echo say($stored == $sent), ' ', say($stored === $sent), ' ', $safe, "\n";
}
