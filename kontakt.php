<?php
// Contact form: checks the request from script.js and sends it to the centre by email.
const RECIPIENT = 'info@fokuslernzentrum.de';

header('Content-Type: application/json; charset=utf-8');

function answer(int $status, bool $ok): void {
  http_response_code($status);
  echo json_encode(['ok' => $ok]);
  exit;
}

function field(array $data, string $key, int $limit): string {
  $value = $data[$key] ?? '';
  return is_string($value) ? mb_substr(trim($value), 0, $limit) : '';
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') answer(405, false);

// Only this site may post here.
$origin = parse_url($_SERVER['HTTP_ORIGIN'] ?? '', PHP_URL_HOST);
if ($origin !== ($_SERVER['HTTP_HOST'] ?? '')) answer(403, false);

$data = json_decode(file_get_contents('php://input', false, null, 0, 20000), true);
if (!is_array($data)) answer(400, false);

// Bots fill the hidden field: pretend it worked, send nothing.
if (field($data, '_gotcha', 100) !== '') answer(200, true);

$name = str_replace(["\r", "\n"], ' ', field($data, 'name', 100));
$email = field($data, 'email', 254);
$grade = field($data, 'grade', 40);
if ($name === '' || $grade === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || field($data, 'consent', 10) !== 'ja') {
  answer(422, false);
}

$body = "Neue Anfrage über die Website\n\n"
  . "Name: $name\n"
  . "E-Mail: $email\n"
  . 'Telefon: ' . field($data, 'phone', 40) . "\n"
  . "Klassenstufe: $grade\n"
  . 'Fächer: ' . field($data, 'subjects', 200) . "\n"
  . 'Lernmodus: ' . field($data, 'mode', 20) . "\n\n"
  . "Nachricht:\n" . field($data, 'message', 2000) . "\n";

$headers = [
  'From' => 'FOKUS Website <' . RECIPIENT . '>',
  'Reply-To' => $email,
  'Content-Type' => 'text/plain; charset=UTF-8',
];
$sent = mail(RECIPIENT, '=?UTF-8?B?' . base64_encode('Neue Anfrage über die Website') . '?=', $body, $headers, '-f' . RECIPIENT);
answer($sent ? 200 : 500, $sent);
