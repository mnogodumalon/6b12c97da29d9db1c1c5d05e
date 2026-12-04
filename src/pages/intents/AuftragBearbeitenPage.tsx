/**
 * Auftrag bearbeiten — 4-Schritt-Wizard.
 * Steps: 1) Offenen Auftrag wählen → 2) Status auf In Arbeit oder Fertig setzen → 3) Endpreis eintragen → 4) Prüfen & speichern.
 * Reads: reparaturauftraege (fahrrad, problembeschreibung, annahmedatum, status, kostenvoranschlag). Writes: reparaturauftraege (status, endpreis — update).
 * Composes: IntentWizardShell, EntitySelectStep, Bound, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldText, fieldDate, fieldNumber, fieldLookup } from '@/lib/journey';
import { useAuftragBearbeitenFlow } from '@/lib/journey/flows/AuftragBearbeiten';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { tx } from '@/i18n';

export default function AuftragBearbeitenPage() {
  const [step, setStep] = useState(1);
  const flow = useAuftragBearbeitenFlow({
    steps: { reparaturauftraege: 1, status: 2, endpreis: 3 },
    items: {
      reparaturauftraege: (r, ctx) => ({
        id: r.id,
        title: fieldText(r, 'problembeschreibung') || tx('Ohne Beschreibung'),
        subtitle: [ctx.ref('fahrrad'), formatDate(fieldDate(r, 'annahmedatum') ?? undefined), fieldLookup(r, 'status')?.label]
          .filter(Boolean)
          .join(' · '),
      }),
    },
  });

  const pick = flow.pick('reparaturauftraege');
  const picked = pick.selectedId ? flow.picks.reparaturauftraege.recordOf(pick.selectedId) : undefined;
  const voranschlag = picked ? fieldNumber(picked, 'kostenvoranschlag') : null;

  const backToPick = (
    <StepNav onBack={() => setStep(1)} nextDisabled>
      {tx('Dieser Schritt braucht die Auswahl aus Schritt 1.')}
    </StepNav>
  );

  return (
    <IntentWizardShell
      title={tx('Auftrag bearbeiten')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Einen offenen Auftrag auf In Arbeit oder Fertig setzen und den Endpreis festhalten.'),
        needs: [tx('Den Auftrag, an dem du arbeitest'), tx('Den Endpreis, falls er fertig ist')],
      }}
    >
      <WizardStep label={tx('Auftrag')} description={tx('Welchen Auftrag möchtest du bearbeiten?')}>
        <EntitySelectStep
          {...flow.picks.reparaturauftraege.select}
          {...pick}
          searchPlaceholder={tx('Beschreibung des Problems …')}
        />
      </WizardStep>

      <WizardStep label={tx('Status')} description={tx('Ist der Auftrag in Arbeit oder schon fertig?')}>
        {!pick.selectedId ? (
          backToPick
        ) : (
          <div className="space-y-4">
            <Bound form={flow.forms.reparaturauftraege} name="status" />
            <StepNav
              onBack={() => setStep(1)}
              onNext={() => flow.validateStep(2)}
              nextStepLabel={tx('Endpreis')}
            />
          </div>
        )}
      </WizardStep>

      <WizardStep label={tx('Endpreis')} description={tx('Beim Fertigmelden trägst du den Endpreis ein.')}>
        {!pick.selectedId ? (
          backToPick
        ) : (
          <div className="space-y-4">
            {voranschlag !== null && (
              <p className="rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
                {tx`Kostenvoranschlag: ${formatCurrency(voranschlag)}`}
              </p>
            )}
            <Bound form={flow.forms.reparaturauftraege} name="endpreis" hint={tx('In Euro, z. B. 89,50')} />
            <StepNav
              onBack={() => setStep(2)}
              onNext={() => flow.validateStep(3)}
              nextStepLabel={tx('Prüfen')}
            />
          </div>
        )}
      </WizardStep>

      <WizardStep label={tx('Prüfen')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            variants={flow.actions}
            whatHappensNext={tx('Der Auftrag wird aktualisiert. Du kannst die Änderung danach zurücknehmen.')}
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
            { label: tx('Fahrrad übergeben'), href: '#/intents/fahrrad-uebergeben' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
