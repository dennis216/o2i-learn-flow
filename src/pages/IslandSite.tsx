import { IslandStart } from './Island';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { loadPracticeHistory, readPractice } from '@/lib/studentPractice';
import { replyToArenaRequest, ARENA_GAME_SOURCE } from '@/lib/arenaBridge';
import { answeredCards, liveDeck } from '@/lib/islandBank';

// Only on explicit request, read the same completed questions as My Review.
// Live practice is a separate opt-in and uses the site's normal Arena history.
export default function IslandSite() {
  const { user } = useAuth();
  async function loadReview() {
    if (!user) throw Error();
    const history = (
      await Promise.all([
        loadPracticeHistory(supabase),
        loadPracticeHistory(supabase, true),
      ])
    ).flat();
    const ids = Array.from(new Set(history.map((row) => row.session_id)));
    const sessions = await Promise.all(
      ids.map((id) => readPractice(supabase, id)),
    );
    return answeredCards(
      sessions.flatMap((row) => row.questions),
      history.map((h) => h.version_id),
    );
  }
  async function loadLive() {
    if (!user) throw Error();
    return liveDeck(async (action, payload) => {
      const reply = await replyToArenaRequest(
        (name, args) => supabase.rpc(name as never, args as never),
        { source: ARENA_GAME_SOURCE, id: 1, action, payload },
      );
      if (!reply.ok) throw Error();
      return reply.data;
    });
  }
  return (
    <IslandStart
      connectionKey={'isle-asked-for-review-' + (user?.id ?? 'guest')}
      loadLive={loadLive}
      key={user?.id ?? 'guest'}
      loadReview={loadReview}
    />
  );
}
