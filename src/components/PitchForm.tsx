import {useState, type FormEvent} from 'react';
import {motion} from 'motion/react';
import {Check, ArrowRight, RotateCcw, Lock, Loader2, ExternalLink} from 'lucide-react';
import {
  sanitizeExternalUrl,
  validateSubmission,
  type ProjectSubmission,
  type SiteSettings,
  type SubmissionFormInput,
} from '../lib/portalLogic';

interface PitchFormProps {
  settings: SiteSettings;
  isConnectedToSheets: boolean;
  onSubmitDossier: (input: SubmissionFormInput) => Promise<ProjectSubmission>;
}

const INITIAL_FORM: SubmissionFormInput = {
  track: '',
  teamName: '',
  projectName: '',
  landingPage: '',
  contactName: '',
  contactWhatsapp: '',
  contactEmail: '',
  speakers: '',
  instagram: '',
  linkedin: '',
  avenueGoal: '',
  collaboration: '',
  consent: false,
};

export function PitchForm({
  settings,
  isConnectedToSheets,
  onSubmitDossier,
}: PitchFormProps) {
  const [form, setForm] = useState<SubmissionFormInput>(INITIAL_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof SubmissionFormInput, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [ticket, setTicket] = useState<ProjectSubmission | null>(null);

  function updateField<K extends keyof SubmissionFormInput>(
    key: K,
    value: SubmissionFormInput[K],
  ) {
    setForm((prev) => ({...prev, [key]: value}));
    if (errors[key]) {
      setErrors((prev) => {
        const next = {...prev};
        delete next[key];
        return next;
      });
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError('');

    const result = validateSubmission(form);
    if (!result.valid) {
      setErrors(result.errors);
      const firstKey = Object.keys(result.errors)[0];
      if (firstKey) {
        const el = document.getElementById(`field-${firstKey}`);
        el?.focus();
      }
      return;
    }

    setSubmitting(true);
    try {
      const created = await onSubmitDossier(form);
      setTicket(created);
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Could not save your submission. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleReset() {
    setForm(INITIAL_FORM);
    setErrors({});
    setSubmitError('');
    setTicket(null);
  }

  if (!settings.intakeOpen && !ticket) {
    return (
      <div className="sunny-glass-card rounded-[40px] p-8 sm:p-11 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-[18px] bg-[#10B981]/20 text-[#047857]">
          <Lock className="h-6 w-6" aria-hidden="true" />
        </div>
        <h3 className="text-[24px] font-extrabold text-[#071F15]">
          Submissions Are Currently Paused
        </h3>
        <p className="mx-auto mt-3 max-w-md text-[15px] font-medium leading-relaxed text-[#071F15]/60">
          IEEE EMBS IIT has temporarily paused intake for the current 60 Seconds of Science
          filming cycle. Check back soon or reach out to the chapter committee for the next
          slot.
        </p>
      </div>
    );
  }

  if (ticket) {
    return (
      <motion.div
        initial={{opacity: 0, scale: 0.96, y: 14}}
        animate={{opacity: 1, scale: 1, y: 0}}
        transition={{duration: 0.45, ease: [0.22, 1, 0.36, 1]}}
        className="sunny-glass-card rounded-[40px] p-7 sm:p-10"
        data-testid="submission-ticket"
        aria-live="polite"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#071F15]/10 pb-5">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#047857]">
              Dossier Registered · {ticket.dossierCode}
            </p>
            <h3 className="mt-1 text-[26px] sm:text-[32px] font-black tracking-tight text-[#071F15]">
              {ticket.projectName}
            </h3>
          </div>
          <span className="rounded-full bg-[#10B981] px-4 py-1.5 font-mono text-xs font-extrabold text-[#071F15]">
            {ticket.track}
          </span>
        </div>

        <p className="mt-5 text-[15px] font-medium leading-relaxed text-[#071F15]/65">
          Your pitch is now logged with IEEE EMBS IIT
          {isConnectedToSheets ? ' and synced straight to the chapter Google Sheet.' : '.'}{' '}
          Our media team will reach out via WhatsApp or email to confirm your 15-minute
          campus shoot slot.
        </p>

        <dl className="mt-6 grid grid-cols-1 gap-4 border-y border-[#071F15]/10 py-5 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-bold uppercase tracking-wider text-[#071F15]/45">
              Team Name
            </dt>
            <dd className="mt-1 text-[15px] font-bold text-[#071F15]">{ticket.teamName}</dd>
          </div>
          <div>
            <dt className="text-xs font-bold uppercase tracking-wider text-[#071F15]/45">
              Primary Contact
            </dt>
            <dd className="mt-1 text-[15px] font-bold text-[#071F15]">
              {ticket.contactName} · {ticket.contactWhatsapp}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-bold uppercase tracking-wider text-[#071F15]/45">
              On-Camera Speaker(s)
            </dt>
            <dd className="mt-1 text-[15px] font-bold text-[#071F15]">{ticket.speakers}</dd>
          </div>
          <div>
            <dt className="text-xs font-bold uppercase tracking-wider text-[#071F15]/45">
              Media Collaboration
            </dt>
            <dd className="mt-1 text-[15px] font-bold text-[#071F15]">
              {ticket.collaboration}
            </dd>
          </div>
          {sanitizeExternalUrl(ticket.landingPage) && (
            <div className="sm:col-span-2">
              <dt className="text-xs font-bold uppercase tracking-wider text-[#071F15]/45">
                Project Landing Page
              </dt>
              <dd className="mt-1">
                <a
                  href={sanitizeExternalUrl(ticket.landingPage)!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[14.5px] font-bold text-[#047857] underline hover:text-[#071F15] break-all"
                >
                  <span>{sanitizeExternalUrl(ticket.landingPage)}</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </a>
              </dd>
            </div>
          )}
        </dl>

        <div className="mt-6">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-2 rounded-[19px] bg-[#071F15]/10 px-5 py-3 text-[14px] font-bold text-[#071F15] transition-colors hover:bg-[#10B981] cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Submit Another Project</span>
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="sunny-glass-card rounded-[40px] p-7 sm:p-10 space-y-6"
    >
      <div className="border-b border-[#071F15]/10 pb-5">
        <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#047857]">
          Reel Intake · Open to ATP &amp; DSGP Teams
        </p>
        <h3 className="mt-1.5 text-[26px] sm:text-[30px] font-black tracking-tight text-[#071F15]">
          Register Your Project Dossier
        </h3>
        <p className="mt-1.5 text-[15px] font-medium text-[#071F15]/60 leading-relaxed">
          Tell us about your team and build so our crew can schedule your 15-minute campus
          shoot.
        </p>
      </div>

      {submitError && (
        <div
          role="alert"
          className="rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800"
        >
          {submitError}
        </div>
      )}

      {/* 1. Project Track + 2. Team Name */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-12">
        <fieldset className="sm:col-span-5">
          <legend className="mb-2 block text-xs font-extrabold uppercase tracking-wider text-[#071F15]/75">
            Project Track <span className="text-[#059669]">*</span>
          </legend>
          <div role="radiogroup" aria-label="Project Track" className="grid grid-cols-2 gap-2.5">
            {(['ATP', 'DSGP'] as const).map((option) => {
              const selected = form.track === option;
              return (
                <button
                  key={option}
                  id={option === 'ATP' ? 'field-track' : undefined}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => updateField('track', option)}
                  className={`min-h-[46px] rounded-[19px] border-2 px-3 py-2 text-[14px] font-extrabold tracking-wide transition-all cursor-pointer ${
                    selected
                      ? 'border-[#071F15] bg-[#10B981] text-[#071F15] shadow-sm'
                      : errors.track
                        ? 'border-red-500 bg-white/80 text-[#071F15]'
                        : 'border-[#071F15]/12 bg-white/75 text-[#071F15]/70 hover:border-[#071F15]/30 hover:text-[#071F15]'
                  }`}
                >
                  {option}
                </button>
              );
            })}
          </div>
          {errors.track && (
            <p role="alert" className="mt-1.5 text-xs font-bold text-red-700">
              {errors.track}
            </p>
          )}
        </fieldset>

        <div className="sm:col-span-7">
          <label
            htmlFor="field-teamName"
            className="mb-2 block text-xs font-extrabold uppercase tracking-wider text-[#071F15]/75"
          >
            Team Name <span className="text-[#059669]">*</span>
          </label>
          <input
            id="field-teamName"
            type="text"
            value={form.teamName}
            onChange={(e) => updateField('teamName', e.target.value)}
            placeholder="e.g. PulseGrid IIT"
            aria-invalid={Boolean(errors.teamName)}
            className={`sunny-input w-full rounded-[19px] px-4 py-3 text-[15px] font-semibold ${
              errors.teamName ? 'sunny-input-error' : ''
            }`}
          />
          {errors.teamName && (
            <p role="alert" className="mt-1.5 text-xs font-bold text-red-700">
              {errors.teamName}
            </p>
          )}
        </div>
      </div>

      {/* 3. Project Name + 5. On-Camera Speaker(s) */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="field-projectName"
            className="mb-2 block text-xs font-extrabold uppercase tracking-wider text-[#071F15]/75"
          >
            Project Name <span className="text-[#059669]">*</span>
          </label>
          <input
            id="field-projectName"
            type="text"
            value={form.projectName}
            onChange={(e) => updateField('projectName', e.target.value)}
            placeholder="e.g. NeuroStride Gait Monitor"
            aria-invalid={Boolean(errors.projectName)}
            className={`sunny-input w-full rounded-[19px] px-4 py-3 text-[15px] font-semibold ${
              errors.projectName ? 'sunny-input-error' : ''
            }`}
          />
          {errors.projectName && (
            <p role="alert" className="mt-1.5 text-xs font-bold text-red-700">
              {errors.projectName}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="field-speakers"
            className="mb-2 block text-xs font-extrabold uppercase tracking-wider text-[#071F15]/75"
          >
            On-Camera Speaker(s) <span className="text-[#059669]">*</span>
          </label>
          <input
            id="field-speakers"
            type="text"
            value={form.speakers}
            onChange={(e) => updateField('speakers', e.target.value)}
            placeholder="Member(s) speaking in the 60s reel"
            aria-invalid={Boolean(errors.speakers)}
            className={`sunny-input w-full rounded-[19px] px-4 py-3 text-[15px] font-semibold ${
              errors.speakers ? 'sunny-input-error' : ''
            }`}
          />
          {errors.speakers && (
            <p role="alert" className="mt-1.5 text-xs font-bold text-red-700">
              {errors.speakers}
            </p>
          )}
        </div>
      </div>

      {/* 4. Mandatory Project Landing Page */}
      <div>
        <div className="mb-2 flex items-baseline justify-between gap-2">
          <label
            htmlFor="field-landingPage"
            className="text-xs font-extrabold uppercase tracking-wider text-[#071F15]/75"
          >
            Project Landing Page URL <span className="text-[#059669]">*</span>
          </label>
          <span className="text-xs font-semibold text-[#047857]">Required</span>
        </div>
        <input
          id="field-landingPage"
          type="url"
          required
          value={form.landingPage}
          onChange={(e) => updateField('landingPage', e.target.value)}
          placeholder="https://yourproject.vercel.app or live demo site"
          aria-invalid={Boolean(errors.landingPage)}
          className={`sunny-input w-full rounded-[19px] px-4 py-3 text-[15px] font-semibold ${
            errors.landingPage ? 'sunny-input-error' : ''
          }`}
        />
        {errors.landingPage && (
          <p role="alert" className="mt-1.5 text-xs font-bold text-red-700">
            {errors.landingPage}
          </p>
        )}
      </div>

      {/* 5. Primary Contact Person (3-part row) */}
      <fieldset>
        <legend className="mb-2 block text-xs font-extrabold uppercase tracking-wider text-[#071F15]/75">
          Primary Contact Person <span className="text-[#059669]">*</span>
        </legend>
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div>
            <label htmlFor="field-contactName" className="sr-only">
              Primary Contact Full Name
            </label>
            <input
              id="field-contactName"
              type="text"
              value={form.contactName}
              onChange={(e) => updateField('contactName', e.target.value)}
              placeholder="Full Name"
              aria-invalid={Boolean(errors.contactName)}
              className={`sunny-input w-full rounded-[19px] px-4 py-3 text-[15px] font-semibold ${
                errors.contactName ? 'sunny-input-error' : ''
              }`}
            />
            {errors.contactName && (
              <p role="alert" className="mt-1.5 text-xs font-bold text-red-700">
                {errors.contactName}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="field-contactWhatsapp" className="sr-only">
              Primary Contact WhatsApp Number
            </label>
            <input
              id="field-contactWhatsapp"
              type="tel"
              value={form.contactWhatsapp}
              onChange={(e) => updateField('contactWhatsapp', e.target.value)}
              placeholder="WhatsApp (+94 77 ...)"
              aria-invalid={Boolean(errors.contactWhatsapp)}
              className={`sunny-input w-full rounded-[19px] px-4 py-3 text-[15px] font-semibold ${
                errors.contactWhatsapp ? 'sunny-input-error' : ''
              }`}
            />
            {errors.contactWhatsapp && (
              <p role="alert" className="mt-1.5 text-xs font-bold text-red-700">
                {errors.contactWhatsapp}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="field-contactEmail" className="sr-only">
              Primary Contact Email Address
            </label>
            <input
              id="field-contactEmail"
              type="email"
              value={form.contactEmail}
              onChange={(e) => updateField('contactEmail', e.target.value)}
              placeholder="Email Address"
              aria-invalid={Boolean(errors.contactEmail)}
              className={`sunny-input w-full rounded-[19px] px-4 py-3 text-[15px] font-semibold ${
                errors.contactEmail ? 'sunny-input-error' : ''
              }`}
            />
            {errors.contactEmail && (
              <p role="alert" className="mt-1.5 text-xs font-bold text-red-700">
                {errors.contactEmail}
              </p>
            )}
          </div>
        </div>
      </fieldset>

      {/* 6. Social Links (Optional) */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <div className="mb-2 flex items-baseline justify-between">
            <label
              htmlFor="field-instagram"
              className="text-xs font-extrabold uppercase tracking-wider text-[#071F15]/75"
            >
              Instagram Link
            </label>
            <span className="text-xs font-semibold text-[#071F15]/45">Optional</span>
          </div>
          <input
            id="field-instagram"
            type="url"
            value={form.instagram}
            onChange={(e) => updateField('instagram', e.target.value)}
            placeholder="https://instagram.com/yourteam"
            aria-invalid={Boolean(errors.instagram)}
            className={`sunny-input w-full rounded-[19px] px-4 py-3 text-[15px] font-semibold ${
              errors.instagram ? 'sunny-input-error' : ''
            }`}
          />
          {errors.instagram && (
            <p role="alert" className="mt-1.5 text-xs font-bold text-red-700">
              {errors.instagram}
            </p>
          )}
        </div>

        <div>
          <div className="mb-2 flex items-baseline justify-between">
            <label
              htmlFor="field-linkedin"
              className="text-xs font-extrabold uppercase tracking-wider text-[#071F15]/75"
            >
              LinkedIn Link
            </label>
            <span className="text-xs font-semibold text-[#071F15]/45">Optional</span>
          </div>
          <input
            id="field-linkedin"
            type="url"
            value={form.linkedin}
            onChange={(e) => updateField('linkedin', e.target.value)}
            placeholder="https://linkedin.com/in/yourproject"
            aria-invalid={Boolean(errors.linkedin)}
            className={`sunny-input w-full rounded-[19px] px-4 py-3 text-[15px] font-semibold ${
              errors.linkedin ? 'sunny-input-error' : ''
            }`}
          />
          {errors.linkedin && (
            <p role="alert" className="mt-1.5 text-xs font-bold text-red-700">
              {errors.linkedin}
            </p>
          )}
        </div>
      </div>

      {/* 7. Avenue & Project Goal */}
      <div>
        <label
          htmlFor="field-avenueGoal"
          className="mb-2 block text-xs font-extrabold uppercase tracking-wider text-[#071F15]/75"
        >
          Avenue &amp; Project Goal <span className="text-[#059669]">*</span>
        </label>
        <textarea
          id="field-avenueGoal"
          rows={3}
          value={form.avenueGoal}
          onChange={(e) => updateField('avenueGoal', e.target.value)}
          placeholder="What avenue or domain does your project cover, and what is its core goal?"
          aria-invalid={Boolean(errors.avenueGoal)}
          className={`sunny-input w-full rounded-[22px] px-4 py-3 text-[15px] font-medium leading-relaxed ${
            errors.avenueGoal ? 'sunny-input-error' : ''
          }`}
        />
        {errors.avenueGoal && (
          <p role="alert" className="mt-1.5 text-xs font-bold text-red-700">
            {errors.avenueGoal}
          </p>
        )}
      </div>

      {/* 8. Media Collaboration */}
      <fieldset>
        <legend className="mb-2.5 block text-[15px] font-bold text-[#071F15]">
          Would you like to publish this as a collaboration with IEEE EMBS IIT media
          channels? <span className="text-[#059669]">*</span>
        </legend>
        <div
          role="radiogroup"
          aria-label="Media Collaboration"
          className="grid grid-cols-1 gap-3 sm:grid-cols-2"
        >
          {(['Yes, Collaborate', 'No, Feature Only'] as const).map((option) => {
            const selected = form.collaboration === option;
            return (
              <button
                key={option}
                id={option === 'Yes, Collaborate' ? 'field-collaboration' : undefined}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => updateField('collaboration', option)}
                className={`min-h-[46px] rounded-[19px] border-2 px-4 py-2.5 text-[14px] font-extrabold transition-all cursor-pointer ${
                  selected
                    ? 'border-[#071F15] bg-[#10B981] text-[#071F15] shadow-sm'
                    : errors.collaboration
                      ? 'border-red-500 bg-white/80 text-[#071F15]'
                      : 'border-[#071F15]/12 bg-white/75 text-[#071F15]/70 hover:border-[#071F15]/30 hover:text-[#071F15]'
                }`}
              >
                {option}
              </button>
            );
          })}
        </div>
        {errors.collaboration && (
          <p role="alert" className="mt-1.5 text-xs font-bold text-red-700">
            {errors.collaboration}
          </p>
        )}
      </fieldset>

      {/* 9. Advertising & Publicity Consent */}
      <div>
        <label
          htmlFor="field-consent"
          className={`flex cursor-pointer items-start gap-3.5 rounded-[22px] border-2 p-4 transition-colors ${
            form.consent
              ? 'border-[#10B981] bg-[#10B981]/12'
              : errors.consent
                ? 'border-red-500 bg-red-50/70'
                : 'border-[#071F15]/10 bg-white/65 hover:border-[#071F15]/22'
          }`}
        >
          <input
            id="field-consent"
            type="checkbox"
            checked={form.consent}
            onChange={(e) => updateField('consent', e.target.checked)}
            className="sr-only"
          />
          <span
            aria-hidden="true"
            className={`mt-0.5 flex h-5.5 w-5.5 shrink-0 items-center justify-center rounded-[7px] border-2 transition-colors ${
              form.consent
                ? 'border-[#071F15] bg-[#10B981] text-[#071F15]'
                : 'border-[#071F15]/35 bg-white text-transparent'
            }`}
          >
            <Check className="h-3.5 w-3.5 stroke-[3]" />
          </span>
          <span className="text-[14px] font-semibold leading-relaxed text-[#071F15]/85">
            I confirm that our team gives IEEE EMBS IIT consent to advertise our
            project/product and post promotional content about it across official channels.{' '}
            <span className="text-[#059669]">*</span>
          </span>
        </label>
        {errors.consent && (
          <p role="alert" className="mt-1.5 text-xs font-bold text-red-700">
            {errors.consent}
          </p>
        )}
      </div>

      {/* Submit Button */}
      <div className="pt-1">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex w-full min-h-[52px] items-center justify-center gap-2 rounded-[19px] bg-[#071F15] px-6 py-3.5 text-[15px] font-extrabold text-[#F4FBF7] shadow-[0_14px_30px_-12px_rgba(7,31,21,0.42)] transition-all hover:-translate-y-0.5 hover:bg-[#10B981] hover:text-[#071F15] disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10B981]"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Saving Project Dossier...</span>
            </>
          ) : (
            <>
              <span>Submit Dossier for 60s Reel</span>
              <ArrowRight className="h-4 w-4 stroke-[2.6]" aria-hidden="true" />
            </>
          )}
        </button>
      </div>
    </form>
  );
}
