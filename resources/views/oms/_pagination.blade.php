@php
    $query = request()->query();
    $lastPage = max(1, (int) ceil($pagination['total'] / $pagination['limit']));
@endphp
<nav class="pagination-v2" aria-label="分页">
    @if ($pagination['page'] > $lastPage)
        <a class="pagination-v2__link pagination-v2__link--quick" href="{{ request()->fullUrlWithQuery(['page' => $lastPage]) }}">返回第 {{ $lastPage }} 页</a>
    @else
        @if ($pagination['page'] > 1)<a class="pagination-v2__link" href="{{ request()->fullUrlWithQuery(['page' => $pagination['page'] - 1]) }}">上一页</a>@endif
        <span class="pagination-v2__link pagination-v2__link--active">{{ $pagination['page'] }} / {{ $lastPage }}</span>
        @if ($pagination['page'] < $lastPage)<a class="pagination-v2__link" href="{{ request()->fullUrlWithQuery(['page' => $pagination['page'] + 1]) }}">下一页</a>@endif
        @if ($lastPage > 3)
            <form class="pagination-v2__jump" action="{{ request()->url() }}" method="GET">
                @foreach ($query as $key => $value)
                    @if ($key !== 'page' && is_string($value))
                        <input type="hidden" name="{{ $key }}" value="{{ $value }}">
                    @endif
                @endforeach
                <input type="number" inputmode="numeric" aria-label="页码" placeholder="页码" name="page" min="1" max="{{ $lastPage }}" required>
                <button type="submit" class="pagination-v2__link pagination-v2__link--quick">跳转</button>
            </form>
        @endif
    @endif
</nav>
