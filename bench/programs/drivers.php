<?php
// A token 9f3a is in the table. Does a question for the number 9 find it?
$p = new PDO(getenv('DSN') ?: 'mysql:host=127.0.0.1;port=3307;dbname=drivers', getenv('DBUSER') ?: 'root', '');
$bad = 0;
foreach ([true, false] as $emulate) {
  $p->setAttribute(PDO::ATTR_EMULATE_PREPARES, $emulate);
  $s = $p->prepare('select count(*) from t where token = ?');
  $s->execute([9]);
  $text = $s->fetchColumn();
  $s->bindValue(1, 9, PDO::PARAM_INT);
  $s->execute();
  $int = $s->fetchColumn();
  foreach (["PDO execute([9])" => [$text, 0], "PDO bindValue(1, 9, PARAM_INT)" => [$int, 1]] as $name => [$found, $want]) { echo str_pad($name, 36), $found ? 'finds it' : 'does not', "\n"; $bad |= (int) $found !== $want; }
}
exit($bad);
