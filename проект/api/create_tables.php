<?php
require_once '../config.php';

try {
    $pdo = getDBConnection();

    $sql = file_get_contents('../database.sql');

    $statements = array_filter(array_map('trim', explode(';', $sql)));

    foreach ($statements as $statement) {
        if (!empty($statement)) {
            $pdo->exec($statement);
        }
    }

    echo json_encode(['success' => true, 'message' => 'Все таблицы созданы успешно']);

} catch (PDOException $e) {
    error_log("Ошибка создания таблиц: " . $e->getMessage());
    echo json_encode(['success' => false, 'message' => 'Ошибка при создании таблиц: ' . $e->getMessage()]);
}
?>