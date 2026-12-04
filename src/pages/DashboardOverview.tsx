import { useMemo, useState } from 'react';
import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import { flowActionFor } from '@/config/plan';
import type { EnrichedReparaturauftraege } from '@/types/enriched';
import { extractRecordId } from '@/services/livingAppsService';
import { formatDate, formatCurrency, lookupKey } from '@/lib/formatters';
import { tx, appLabel } from '@/i18n';
import { useClock, gruss, namen } from '@/lib/polish';
import { DashboardGrid } from '@/components/DashboardGrid';
import { WorkList } from '@/components/WorkList';
import { StatStrip, StatStripItem } from '@/components/StatCard';
import { Button } from '@/components/ui/button';
import { IconPlus, IconCircleCheck, IconTool, IconInbox, IconBike } from '@tabler/icons-react';

type StatusKey = 'angenommen' | 'in_arbeit' | 'fertig' | 'abgeholt';

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const crud = useEntityCrud(data);
  const clock = useClock();
  const enrichedFahrraeder = crud.enriched.fahrraeder;
  const auftraege = crud.enriched.reparaturauftraege;
  const [filter, setFilter] = useState<StatusKey>('fertig');

  const besitzerByFahrrad = useMemo(() => {
    const m = new Map<string, string>();
    enrichedFahrraeder.forEach(f => m.set(f.record_id, f.besitzerName));
    return m;
  }, [enrichedFahrraeder]);

  const kundeOf = (r: EnrichedReparaturauftraege) => {
    const id = extractRecordId(r.fields.fahrrad);
    return (id && besitzerByFahrrad.get(id)) || '';
  };

  const byAge = (a: EnrichedReparaturauftraege, b: EnrichedReparaturauftraege) =>
    (a.fields.annahmedatum ?? '').localeCompare(b.fields.annahmedatum ?? '');

  const withStatus = (s: StatusKey) =>
    auftraege.filter(r => lookupKey(r.fields.status) === s).sort(byAge);

  const angenommen = withStatus('angenommen');
  const inArbeit = withStatus('in_arbeit');
  const fertig = withStatus('fertig');
  const abgeholt = withStatus('abgeholt');
  const lists: Record<StatusKey, EnrichedReparaturauftraege[]> = {
    angenommen, in_arbeit: inArbeit, fertig, abgeholt,
  };
  const offen = [...angenommen, ...inArbeit].sort(byAge);

  const nextTarget = (s: StatusKey): StatusKey | null =>
    s === 'angenommen' ? 'in_arbeit' : s === 'in_arbeit' ? 'fertig' : s === 'fertig' ? 'abgeholt' : null;

  const actionFor = (r: EnrichedReparaturauftraege) => {
    const s = lookupKey(r.fields.status) as StatusKey;
    const target = nextTarget(s);
    if (!target) return undefined;
    const go = flowActionFor('reparaturauftraege', 'status', r.record_id, target);
    if (!go) return undefined;
    const label = target === 'abgeholt' ? tx('Übergeben') : target === 'fertig' ? tx('Fertig') : tx('Starten');
    return { label, onClick: go };
  };

  const statusWord = (s: StatusKey) =>
    s === 'fertig' ? tx('Fertig') : s === 'in_arbeit' ? tx('In Arbeit') : s === 'angenommen' ? tx('Angenommen') : tx('Abgeholt');
  const statusColor = (s: StatusKey) =>
    s === 'fertig' ? 'text-emerald-600' : s === 'in_arbeit' ? 'text-amber-600' : 'text-muted-foreground';

  const toItem = (r: EnrichedReparaturauftraege) => {
    const s = lookupKey(r.fields.status) as StatusKey;
    const kunde = kundeOf(r);
    const price = r.fields.endpreis ?? r.fields.kostenvoranschlag;
    return {
      id: r.record_id,
      title: kunde ? `${kunde} · ${r.fahrradName}` : r.fahrradName,
      secondLine: (
        <>
          <span className={`font-medium ${statusColor(s)}`}>{statusWord(s)}</span>
          <span className="text-muted-foreground">
            {' · '}{tx('seit')} {formatDate(r.fields.annahmedatum)}
            {price != null ? ` · ${formatCurrency(price)}` : ''}
          </span>
        </>
      ),
      action: actionFor(r),
    };
  };

  const open = (list: EnrichedReparaturauftraege[]) => (id: string) => {
    const r = list.find(x => x.record_id === id);
    if (r) crud.reparaturauftraege.openDetail(r);
  };

  const names = (list: EnrichedReparaturauftraege[]) => namen(list.map(kundeOf).filter(Boolean));
  const context = fertig.length > 0
    ? tx`${names(fertig)} können ihr Rad abholen.`
    : offen.length > 0
      ? tx`Gerade in der Werkstatt: ${names(offen)}.`
      : tx('Alles abgeholt — die Werkstatt ist frei.');

  const mainTitle = filter === 'fertig' ? tx('Fertig – wartet auf Abholung')
    : filter === 'in_arbeit' ? tx('In Arbeit')
    : filter === 'angenommen' ? tx('Neu angenommen')
    : tx('Abgeholt');
  const toggle = (s: StatusKey) => setFilter(f => (f === s ? 'fertig' : s));
  const mainList = lists[filter];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold">{gruss(clock)}</h1>
          <p className="text-sm text-muted-foreground">{context}</p>
        </div>
        <Button asChild className="shrink-0">
          <a href="#/intents/auftrag-annehmen">
            <IconPlus size={16} className="shrink-0" />
            {tx('Auftrag annehmen')}
          </a>
        </Button>
      </div>

      <DashboardGrid
        variant="split"
        kpis={
          <StatStrip>
            <StatStripItem
              title={tx('Fertig')} value={fertig.length}
              icon={<IconCircleCheck size={18} />}
              tone={fertig.length > 0 ? 'success' : 'default'}
              onClick={() => toggle('fertig')} active={filter === 'fertig'}
            />
            <StatStripItem
              title={tx('In Arbeit')} value={inArbeit.length}
              icon={<IconTool size={18} />}
              onClick={() => toggle('in_arbeit')} active={filter === 'in_arbeit'}
            />
            <StatStripItem
              title={tx('Angenommen')} value={angenommen.length}
              icon={<IconInbox size={18} />}
              onClick={() => toggle('angenommen')} active={filter === 'angenommen'}
            />
            <StatStripItem
              title={tx('Abgeholt')} value={abgeholt.length}
              icon={<IconBike size={18} />}
              onClick={() => toggle('abgeholt')} active={filter === 'abgeholt'}
            />
          </StatStrip>
        }
        primary={
          <WorkList
            title={mainTitle}
            max={10}
            items={mainList.map(toItem)}
            onItemClick={open(mainList)}
            empty={{
              text: tx('Hier ist gerade nichts.'),
              action: { label: tx('Auftrag annehmen'), onClick: () => { window.location.hash = '#/intents/auftrag-annehmen'; } },
            }}
          />
        }
        aside={
          <WorkList
            title={tx('Offene Aufträge – älteste zuerst')}
            max={8}
            items={offen.map(toItem)}
            onItemClick={open(offen)}
            empty={{
              text: tx('Keine offenen Aufträge.'),
              action: { label: tx('Auftrag annehmen'), onClick: () => { window.location.hash = '#/intents/auftrag-annehmen'; } },
            }}
          />
        }
      />
      {crud.surfaces}
    </div>
  );
}
