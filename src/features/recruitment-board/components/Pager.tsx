import { Button } from '@/components/ui/button'
import { Pagination, PaginationContent, PaginationItem } from '@/components/ui/pagination'

/** 이전, the page of how many, 다음: under the applicants list and the archive. The page is read out by the list's own status line, so the one here is for the eye. */
export function Pager({
  page,
  totalPages,
  onChange,
}: {
  page: number
  totalPages: number
  onChange: (page: number) => void
}) {
  return (
    <Pagination aria-label="지원자 페이지 탐색">
      <PaginationContent>
        <PaginationItem>
          <Button
            type="button"
            variant="outline"
            aria-label="이전 페이지"
            disabled={page === 1}
            onClick={() => onChange(page - 1)}
          >
            이전
          </Button>
        </PaginationItem>
        <PaginationItem>
          <span aria-hidden="true">
            {page} / {totalPages} 페이지
          </span>
        </PaginationItem>
        <PaginationItem>
          <Button
            type="button"
            variant="outline"
            aria-label="다음 페이지"
            disabled={page === totalPages}
            onClick={() => onChange(page + 1)}
          >
            다음
          </Button>
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  )
}
