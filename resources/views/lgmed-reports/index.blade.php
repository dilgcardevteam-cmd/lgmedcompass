<x-app-layout>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.css" rel="stylesheet">
    @include('lgmed-reports.partials.styles')

    <div class="lr-page">
        <div class="lr-head">
            <div>
                <h1 style="font-size: 2.75rem; font-weight: 800; line-height: 1.1; color: #78350f;">1ClickMe</h1>
                <p style="margin: .35rem 0 0; color: #92400e; font-size: 1.05rem; font-weight: 600;">One Consolidated Links for Information Collection and Knowledge Management Efforts</p>
            </div>
        </div>
        @if ($canManage)
            <div style="display: flex; justify-content: flex-end; margin-bottom: 1rem;">
                <button type="button" class="lr-btn" data-lr-add><i class="bi bi-plus-lg"></i> Add Report</button>
            </div>
        @endif

        @if (session('success'))
            <div class="lr-flash success">{{ session('success') }}</div>
        @endif
        @if (session('error'))
            <div class="lr-flash error">{{ session('error') }}</div>
        @endif

        @include('lgmed-reports.partials.listing', ['action' => route('lgmed-reports.index'), 'isPublic' => false])
    </div>

    @if ($canManage)
        @include('lgmed-reports.partials.form-modal')
    @endif
</x-app-layout>
