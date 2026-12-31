<?php

namespace App\Http\Controllers;

use App\Http\Requests\CompleteMatchRequest;
use App\Models\GameMatch;
use App\Models\PlayerProfile;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class GameMatchController extends Controller
{
    /**
     * Mulai pertandingan baru — catat ke DB, kembalikan ID untuk frontend.
     */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'difficulty' => ['required', Rule::in(['easy', 'normal', 'hard'])],
        ]);

        $match = $request->user()->gameMatches()->create([
            'difficulty'  => $data['difficulty'],
            'status'      => 'started',
            'started_at'  => now(),
        ]);

        return response()->json($match, 201);
    }

    /**
     * Kirim hasil pertandingan dari frontend dan simpan ke DB.
     * Backend memvalidasi kewajaran data (rank unik, durasi masuk akal),
     * lalu memberi XP/level pemain di transaksi yang sama.
     */
    public function complete(CompleteMatchRequest $request, GameMatch $match): JsonResponse
    {
        $this->authorize('complete', $match);

        $data = $request->validated();

        // Validasi kewajaran: rank pemain + rank semua lawan harus unik 1-4
        $allRanks = array_merge(
            [$data['player_rank']],
            array_column($data['opponents'], 'final_rank')
        );
        sort($allRanks);
        if ($allRanks !== [1, 2, 3, 4]) {
            return response()->json([
                'message' => 'Invalid ranks: player and opponents must hold unique ranks 1–4.',
            ], 422);
        }

        $xpGained = 0;

        DB::transaction(function () use ($match, $data, &$xpGained): void {
            $match->update([
                'status'           => 'completed',
                'ended_at'         => now(),
                'duration_seconds' => $data['duration_seconds'],
                'player_score'     => $data['player_score'],
                'player_progress'  => $data['player_progress'],
                'player_rank'      => $data['player_rank'],
            ]);

            foreach ($data['opponents'] as $opp) {
                $match->opponents()->create($opp);
            }

            // Reward sederhana: XP dasar per peringkat × pengali kesulitan.
            $xpGained = $this->awardMatchXp($match, $data['player_rank']);
        });

        return response()->json([
            ...$match->fresh()->load('opponents')->toArray(),
            'xp_gained' => $xpGained,
            'profile'   => $match->user->profile,
        ]);
    }

    /**
     * Tambah XP PlayerProfile dan hitung ulang level (naik tiap 100 XP).
     * Kembalikan XP yang diperoleh pertandingan ini.
     */
    private function awardMatchXp(GameMatch $match, int $playerRank): int
    {
        $baseByRank = [1 => 100, 2 => 60, 3 => 40, 4 => 20];
        $multiplier = ['easy' => 1.0, 'normal' => 1.25, 'hard' => 1.5];

        $xp = (int) round(
            ($baseByRank[$playerRank] ?? 20)
            * ($multiplier[$match->difficulty] ?? 1.0),
        );

        /** @var PlayerProfile $profile */
        $profile = $match->user->profile()->firstOrCreate([], [
            'level' => 1,
            'xp'    => 0,
        ]);

        $newXp    = $profile->xp + $xp;
        $newLevel = intdiv(max(0, $newXp), 100) + 1;

        $profile->update([
            'xp'    => $newXp,
            'level' => $newLevel,
        ]);

        return $xp;
    }

    /**
     * Statistik ringkas pertandingan milik user (hanya yang completed).
     */
    public function stats(Request $request): JsonResponse
    {
        $query = $request->user()->gameMatches()->completed();

        $total    = (clone $query)->count();
        $wins     = (clone $query)->where('player_rank', 1)->count();
        $avgProg  = (clone $query)->avg('player_progress');
        $avgScore = (clone $query)->avg('player_score');
        $bestDuration = (clone $query)->whereNotNull('duration_seconds')->min('duration_seconds');

        return response()->json([
            'total_completed'       => $total,
            'wins'                  => $wins,
            'win_rate'              => $total > 0 ? round($wins / $total * 100, 1) : 0.0,
            'avg_player_progress'   => $avgProg  !== null ? round((float) $avgProg, 1) : null,
            'avg_player_score'      => $avgScore !== null ? round((float) $avgScore)  : null,
            'best_duration_seconds' => $bestDuration,
        ]);
    }

    /**
     * Riwayat pertandingan milik user (paginasi 15 per halaman).
     */
    public function history(Request $request): JsonResponse
    {
        $matches = $request->user()
            ->gameMatches()
            ->with('opponents')
            ->latest()
            ->paginate(15);

        return response()->json($matches);
    }

    /**
     * Detail satu pertandingan.
     */
    public function show(Request $request, GameMatch $match): JsonResponse
    {
        $this->authorize('view', $match);

        return response()->json($match->load('opponents'));
    }
}
