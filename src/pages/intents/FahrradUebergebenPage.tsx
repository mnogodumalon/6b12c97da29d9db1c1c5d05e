/**
 * Fahrrad übergeben — 3-Schritt-Wizard.
 * Steps: 1) Fertigen Auftrag wählen → 2) Endpreis prüfen oder ergänzen → 3) Prüfen & als abgeholt markieren.
 * Reads: reparaturauftraege. Writes: reparaturauftraege (endpreis, status=abgeholt; updateReparaturauftraegeEntry via the hook's plan).
 * Composes: IntentWizardShell, EntitySelectStep, Bound, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldText, fieldNumber, fieldDate, fieldLookup } from '@/lib/journey';
import { useFahrradUebergebenFlow } from '@/lib/journey/flows/FahrradUebergeben';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { tx } from '@/i18n';

export default function FahrradUebergebenPage() {
  const [step, setStep] = useState(1);
  const flow = useFahrradUebergebenFlow({
    steps: { reparaturauftraege: 1, endpreis: 2 },
    where: { reparaturauftraege: r => fieldLookup(r, 'status')?.key === 'fertig' },
    items: {
      reparaturauftraege: (r, ctx) => ({
        id: r.id,
        title: ctx.ref('fahrrad') ?? fieldText(r, 'problembeschreibung'),
        subtitle: tx`${fieldText(r, 'problembeschreibung')} · angenommen am ${fieldDate(r, 'annahmedatum') ? formatDate(fieldDate(r, 'annahmedatum')!) : '—'}`,
      }),
    },
  });

  const target = flow.targets.reparaturauftraege.record;
  const kosten = target ? fieldNumber(target, 'kostenvoranschlag') : null;

  return (
    <IntentWizardShell
      title={tx('Fahrrad übergeben')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Ein fertiges Fahrrad bei Abholung übergeben und den Endpreis festhalten.'),
        needs: [tx('Der fertige Reparaturauftrag'), tx('Der Endpreis')],
      }}
    >
      <WizardStep label={tx('Auftrag')} description={tx('Welches fertige Fahrrad wird gerade abgeholt?')}>
        <EntitySelectStep
          {...flow.picks.reparaturauftraege.select}
          {...flow.pick('reparaturauftraege')}
          searchPlaceholder={tx('Fahrrad oder Problem suchen …')}
          emptyText={tx('Kein Auftrag steht auf „Fertig“. Erst im Ablauf „Auftrag bearbeiten“ fertigstellen.')}
        />
      </WizardStep>
      <WizardStep
        label={tx('Endpreis')}
        description={tx('Prüfe den Preis, den der Kunde zahlt, und ergänze ihn bei Bedarf.')}
        needs={['reparaturauftraege']}
      >
        <div className="space-y-4">
          {target && (
            <div className="rounded-xl border border-border bg-muted p-3 text-sm space-y-1">
              <p className="font-medium text-foreground">{fieldText(target, 'problembeschreibung')}</p>
              <p className="text-muted-foreground">
                {kosten != null ? tx`Kostenvoranschlag: ${formatCurrency(kosten)}` : tx('Kein Kostenvoranschlag erfasst')}
              </p>
            </div>
          )}
          <Bound form={flow.forms.reparaturauftraege} name="endpreis" hint={tx('In Euro, z. B. 89.50')} />
          <StepNav
            onBack={() => setStep(1)}
            onNext={() => flow.validateStep(2)}
            nextStepLabel={tx('Prüfen')}
          />
        </div>
      </WizardStep>
      <WizardStep label={tx('Prüfen')} description={tx('Alles richtig? Dann wird der Auftrag auf „Abgeholt“ gesetzt.')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            items={[{ key: 'status', label: tx('Neuer Status'), value: tx('Abgeholt') }]}
            whatHappensNext={tx('Der Auftrag gilt als abgeschlossen und ist übergeben.')}
          />
        )}
      </WizardStep>
      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          undo={flow.undo}
          next={[
            { label: tx('Weiteres Fahrrad übergeben'), onClick: () => { flow.reset(); setStep(1); } },
            { label: tx('Auftrag annehmen'), href: '#/intents/auftrag-annehmen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
          whatHappensNext={tx('Falls etwas schiefging, kannst du die Übergabe zurücknehmen.')}
        />
      )}
    </IntentWizardShell>
  );
}
