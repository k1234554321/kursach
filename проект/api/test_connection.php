<?php
header('Content-Type: application/json; charset=utf-8');

require_once '../config.php';

$result = [
    'php_version' => phpversion(),
    'pdo_available' => extension_loaded('pdo'),
    'pdo_mysql_available' => extension_loaded('pdo_mysql'),
    'config' => [
        'host' => DB_HOST,
        'database' => DB_NAME,
        'user' => DB_USER,
        'charset' => DB_CHARSET
    ],
    'connection' => null,
    'error' => null
];

try {
    $pdo = getDBConnection();
    $result['connection'] = 'success';

    $stmt = $pdo->query("SHOW TABLES LIKE 'users'");
    $tableExists = $stmt->rowCount() > 0;
    $result['table_exists'] = $tableExists;

} catch (Exception $e) {
    $result['connection'] = 'failed';
    $result['error'] = $e->getMessage();
}

echo json_encode($result, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
?>

