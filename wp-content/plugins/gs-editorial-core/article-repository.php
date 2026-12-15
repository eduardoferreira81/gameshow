<?php
declare(strict_types=1);
namespace Gameshow\Editorial;

interface ArticleRepository {
    /**
     * Page of published, unprotected articles, newest first (ID descending breaks ties).
     * Dates are RFC3339, represented in UTC. IDs, totals and pages are integers.
     * @return array{items:array,total:int,pages:int}
     */
    public function published(int $page, int $per_page): array;
}

function validate_article_page(int $page, int $per_page): void {
    if ($page < 1 || $page > 500 || $per_page < 1 || $per_page > 25) {
        throw new \InvalidArgumentException('Pagina fora do intervalo permitido.');
    }
}

/** Ephemeral test double. No I/O, process persistence, or fallback in production. */
final class MemoryArticleRepository implements ArticleRepository {
    public function __construct(private readonly array $fixtures) {}
    public function published(int $page, int $per_page): array {
        validate_article_page($page, $per_page);
        $articles = [];
        foreach ($this->fixtures as $fixture) {
            if ($fixture['status'] === 'publish' && !$fixture['protected']) {
                $articles[] = $fixture['article'];
            }
        }
        usort($articles, static fn (array $a, array $b): int =>
            (new \DateTimeImmutable($b['published_at']) <=> new \DateTimeImmutable($a['published_at']))
            ?: ($b['id'] <=> $a['id']));
        $total = count($articles);
        return [
            'items' => array_slice($articles, ($page - 1) * $per_page, $per_page),
            'total' => $total,
            'pages' => intdiv($total + $per_page - 1, $per_page),
        ];
    }
}
