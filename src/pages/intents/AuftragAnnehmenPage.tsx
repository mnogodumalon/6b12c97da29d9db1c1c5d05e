/**
 * Auftrag annehmen — 4-Schritt-Wizard.
 * Steps: 1) Kunde wählen oder neu erfassen → 2) Fahrrad wählen oder neu erfassen → 3) Problem & Kostenvoranschlag → 4) Prüfen & annehmen.
 * Reads: kunden, fahrraeder. Writes: kunden (optional), fahrraeder (optional), reparaturauftraege.
 * Composes: IntentWizardShell, EntitySelectStep, Bound, StepNav, SummaryStep, SuccessStep.
 */
import { useRef, useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldRef, fieldText } from '@/lib/journey';
import { useAuftragAnnehmenFlow } from '@/lib/journey/flows/AuftragAnnehmen';
import { tx } from '@/i18n';

export default function AuftragAnnehmenPage() {
  const [step, setStep] = useState(1);
  const ownerRef = useRef<string | null>(null);

  const flow = useAuftragAnnehmenFlow({
    steps: {
      besitzer: 1, vorname: 1, nachname: 1, telefon: 1, email: 1,
      fahrrad: 2, marke: 2, typ: 2, rahmennummer: 2,
      problembeschreibung: 3, kostenvoranschlag: 3,
    },
    items: {
      besitzer: r => ({
        id: r.id,
        title: `${fieldText(r, 'vorname')} ${fieldText(r, 'nachname')}`.trim(),
        subtitle: fieldText(r, 'telefon') || fieldText(r, 'email'),
      }),
      fahrrad: r => ({
        id: r.id,
        title: fieldText(r, 'marke'),
        subtitle: [fieldText(r, 'typ'), fieldText(r, 'rahmennummer')].filter(Boolean).join(' · '),
      }),
    },
    where: {
      fahrrad: r => ownerRef.current != null && fieldRef(r, 'besitzer') === ownerRef.current,
    },
  });

  const ownerId = flow.pick('besitzer').selectedId ?? null;
  ownerRef.current = ownerId;

  return (
    <IntentWizardShell
      title={tx('Auftrag annehmen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Kunde und Fahrrad erfassen und den Reparaturauftrag anlegen.'),
        needs: [tx('Name des Kunden'), tx('Marke des Fahrrads'), tx('Problembeschreibung')],
      }}
    >
      <WizardStep label={tx('Kunde')} description={tx('Wähle einen bestehenden Kunden oder erfasse einen neuen.')}>
        <div className="space-y-6">
          <EntitySelectStep
            {...flow.picks.besitzer.select}
            {...flow.pick('besitzer')}
            searchPlaceholder={tx('Name suchen …')}
            avatar="initials"
          />
          <div className="space-y-4 rounded-2xl border border-border bg-card p-4">
            <p className="text-sm font-medium text-foreground">{tx('Oder neuen Kunden erfassen')}</p>
            <Bound form={flow.forms.kunden} name="vorname" />
            <Bound form={flow.forms.kunden} name="nachname" />
            <Bound form={flow.forms.kunden} name="telefon" />
            <Bound form={flow.forms.kunden} name="email" />
          </div>
          <StepNav onNext={() => flow.validateStep(1)} nextStepLabel={tx('Fahrrad')} hideBack />
        </div>
      </WizardStep>

      <WizardStep label={tx('Fahrrad')} description={tx('Wähle ein Fahrrad des Kunden oder erfasse ein neues.')}>
        <div className="space-y-6">
          {ownerId && (
            <EntitySelectStep
              key={ownerId}
              {...flow.picks.fahrrad.select}
              {...flow.pick('fahrrad')}
              searchPlaceholder={tx('Marke suchen …')}
              avatar="none"
            />
          )}
          <div className="space-y-4 rounded-2xl border border-border bg-card p-4">
            <p className="text-sm font-medium text-foreground">{tx('Oder neues Fahrrad erfassen')}</p>
            <Bound form={flow.forms.fahrraeder} name="marke" />
            <Bound form={flow.forms.fahrraeder} name="typ" />
            <Bound form={flow.forms.fahrraeder} name="rahmennummer" />
          </div>
          <StepNav onBack={() => setStep(1)} onNext={() => flow.validateStep(2)} nextStepLabel={tx('Problem')} />
        </div>
      </WizardStep>

      <WizardStep label={tx('Problem')} description={tx('Beschreibe, was am Fahrrad zu tun ist.')}>
        <div className="space-y-4">
          <Bound form={flow.forms.reparaturauftraege} name="problembeschreibung" rows={4} />
          <Bound form={flow.forms.reparaturauftraege} name="kostenvoranschlag" hint={tx('In Euro, optional')} />
          <StepNav onBack={() => setStep(2)} onNext={() => flow.validateStep(3)} nextStepLabel={tx('Prüfen')} />
        </div>
      </WizardStep>

      <WizardStep label={tx('Prüfen')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            variants={flow.actions}
            whatHappensNext={tx('Der Auftrag wird mit dem heutigen Annahmedatum gespeichert.')}
          />
        )}
      </WizardStep>

      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          next={[
            { label: tx('Auftrag bearbeiten'), href: '#/intents/auftrag-bearbeiten' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
