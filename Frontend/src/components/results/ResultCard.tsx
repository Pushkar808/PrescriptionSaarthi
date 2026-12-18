"use client";

import { usePrescription } from "@/context/PrescriptionContext";
import { getDictionary } from "@/i18n";
import type { AnalyzeResultItem } from "@/types/prescription";
import {
  formatInr,
  formatSaltsLine,
  formatShortInr,
  getUnitAbbreviation,
} from "@/utils/format";
import { StatusBadge } from "@/components/ui/StatusBadge";

interface ResultCardProps {
  result: AnalyzeResultItem;
  isUpdating: boolean;
  onSelectCandidate: (tempId: string, candidateId: string) => void;
}

export function ResultCard({
  result,
  isUpdating,
  onSelectCandidate,
}: ResultCardProps) {
  const { lang } = usePrescription();
  const dict = getDictionary(lang);

  const hasNtiFlag = result.flags.some((f) => f.code === "NTI_DRUG");
  const infoFlags = result.flags.filter(
    (f) =>
      f.code !== "NTI_DRUG" &&
      f.code !== "RESTRICTED" &&
      f.code !== "NEEDS_CONFIRMATION" &&
      f.code !== "NO_GENERIC" &&
      f.code !== "FREQUENCY_ASSUMED" &&
      f.code !== "LOW_READ_CONFIDENCE"
  );

  // Restricted item: neutral card, NO swap or price comparison shown
  if (result.status === "restricted") {
    const med = result.prescribed;
    const subline = med
      ? formatSaltsLine(med.salts, dict.forms[med.form])
      : `${result.inputStrength} · ${dict.forms[result.inputForm]}`;

    return (
      <article className="bg-light-surface-container-low border border-light-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-sm">
        <header className="flex items-start justify-between gap-gutter-sm">
          <div className="flex flex-col gap-gutter-xs min-w-0">
            <h2 className="font-title text-title-lg text-light-on-surface">
              {med?.brand ?? result.inputName}
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              {subline}
            </p>
          </div>
          <StatusBadge variant="neutral" label={dict.results.restrictedTag} />
        </header>
        <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
          {dict.results.restrictedMsg}
        </p>
      </article>
    );
  }

  // Needs confirmation: interactive candidate chips ("Did you mean...?")
  if (result.status === "needs_confirmation") {
    const subParts = [
      result.inputStrength,
      dict.forms[result.inputForm],
      result.inputFrequency,
      result.inputDuration,
    ].filter(Boolean);

    return (
      <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
        <header className="flex items-start justify-between gap-gutter-sm">
          <div className="flex flex-col gap-gutter-xs min-w-0">
            <h2 className="font-title text-title-lg text-light-on-surface">
              {[result.inputName, result.inputStrength].filter(Boolean).join(" ")}
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              {subParts.join(" · ")}
            </p>
          </div>
          <StatusBadge
            variant="warning"
            icon="help"
            label={dict.results.confirmMatchBadge}
          />
        </header>

        <div className="flex flex-col gap-gutter-sm">
          <span className="font-label text-label-md text-light-on-surface-variant">
            {dict.results.didYouMean}
          </span>
          <div className="flex flex-wrap gap-gutter-sm">
            {result.candidates.map((cand) => (
              <button
                key={cand.id}
                type="button"
                disabled={isUpdating}
                onClick={() => onSelectCandidate(result.tempId, cand.id)}
                className="min-h-[44px] px-gutter-md py-gutter-sm rounded-full bg-light-surface-container-low border border-light-outline-variant font-label text-label-md text-light-on-surface hover:bg-light-surface-variant active:bg-light-primary active:text-light-on-primary transition-colors duration-state-change disabled:opacity-60 cursor-pointer"
              >
                <span>
                  {cand.brand}
                  {cand.manufacturer ? ` · ${cand.manufacturer}` : ""}
                </span>
              </button>
            ))}
          </div>
        </div>
      </article>
    );
  }

  // No match or no generic listed
  if (result.status === "no_match" || result.status === "no_generic") {
    const med = result.prescribed;
    const subline = med
      ? formatSaltsLine(med.salts, dict.forms[med.form], result.inputFrequency)
      : [result.inputStrength, dict.forms[result.inputForm], result.inputFrequency]
          .filter(Boolean)
          .join(" · ");

    return (
      <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-sm">
        <header className="flex items-start justify-between gap-gutter-sm">
          <div className="flex flex-col gap-gutter-xs min-w-0">
            <h2 className="font-title text-title-lg text-light-on-surface">
              {med?.brand ?? result.inputName}
            </h2>
            {subline ? (
              <p className="font-body text-body-md text-light-on-surface-variant">
                {subline}
              </p>
            ) : null}
          </div>
          <StatusBadge
            variant="neutral"
            label={
              result.status === "no_match"
                ? dict.results.noMatchTag
                : dict.results.noGenericTag
            }
          />
        </header>
        <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
          {result.status === "no_match"
            ? dict.results.noMatchMsg
            : dict.results.noGenericMsg}
        </p>
      </article>
    );
  }

  // Matched with generic alternatives
  const prescribed = result.prescribed;
  const unit = getUnitAbbreviation(prescribed?.form ?? result.inputForm);
  const subline = prescribed
    ? formatSaltsLine(
        prescribed.salts,
        dict.forms[prescribed.form],
        result.inputFrequency
      )
    : [result.inputStrength, dict.forms[result.inputForm], result.inputFrequency]
        .filter(Boolean)
        .join(" · ");

  const packLine =
    prescribed?.mrp != null && prescribed?.packSize != null
      ? `${formatShortInr(prescribed.mrp)} / ${prescribed.packSize}`
      : null;

  return (
    <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
      <header className="flex items-start justify-between gap-gutter-sm">
        <div className="flex flex-col gap-gutter-xs min-w-0">
          <h2 className="font-title text-title-lg text-light-on-surface">
            {prescribed?.brand ?? result.inputName}
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant">
            {subline}
          </p>
        </div>
        <div className="text-right shrink-0">
          <p className="font-mono text-mono-sm text-light-on-surface tabular-nums">
            {prescribed?.pricePerUnit != null
              ? `${formatInr(prescribed.pricePerUnit)}/${unit}`
              : dict.common.priceNotAvailable}
          </p>
          {packLine ? (
            <p className="font-body text-body-md text-light-on-surface-variant tabular-nums">
              {packLine}
            </p>
          ) : null}
        </div>
      </header>

      {hasNtiFlag ? (
        <div
          className="bg-warning-container text-on-warning-container rounded-md p-gutter-md flex items-start gap-gutter-sm"
          role="status"
        >
          <span
            className="material-symbols-outlined text-[18px] shrink-0 mt-0.5"
            aria-hidden="true"
          >
            warning
          </span>
          <p className="font-body text-body-md text-on-warning-container text-pretty">
            {dict.results.ntiFlag}
          </p>
        </div>
      ) : null}

      {infoFlags.length > 0 ? (
        <div className="flex flex-col gap-gutter-xs">
          {infoFlags.map((flag) => (
            <p
              key={flag.code}
              className="font-body text-body-md text-light-on-surface-variant"
            >
              {dict.flags[flag.code]}
            </p>
          ))}
        </div>
      ) : null}

      {result.alternatives.map((alt) => {
        const altUnit = getUnitAbbreviation(alt.form);
        const sourceLabel =
          alt.source === "janaushadhi"
            ? dict.results.janAushadhiTag
            : dict.results.brandAltTag;

        return (
          <div
            key={alt.id}
            className="bg-light-surface-container-low rounded-md p-gutter-md border border-light-outline-variant flex flex-col gap-gutter-sm"
          >
            <div className="flex items-center justify-between gap-gutter-sm flex-wrap">
              <div className="flex items-center gap-gutter-xs flex-wrap">
                <StatusBadge variant="status" label={sourceLabel} />
                {alt.isSplitCombination ? (
                  <StatusBadge
                    variant="warning"
                    label={dict.results.splitSaltBadge}
                  />
                ) : null}
              </div>
              {alt.savingPerUnit != null && alt.savingPercent != null ? (
                <StatusBadge
                  variant="success"
                  icon="savings"
                  tabular
                  label={`${dict.results.savePrefix} ${formatInr(alt.savingPerUnit)} (${alt.savingPercent}%)`}
                />
              ) : null}
            </div>
            {alt.isSplitCombination && alt.components && alt.components.length > 0 ? (
              <div className="flex flex-col gap-gutter-xs">
                {alt.components.map((comp) => (
                  <div
                    key={comp.id}
                    className="flex items-center justify-between gap-gutter-sm"
                  >
                    <span className="font-title text-title-md text-light-on-surface">
                      {comp.brand}
                    </span>
                    <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums shrink-0">
                      {comp.pricePerUnit != null
                        ? `${formatInr(comp.pricePerUnit)}/${getUnitAbbreviation(comp.form)}`
                        : dict.common.priceNotAvailable}
                    </span>
                  </div>
                ))}
                <div className="flex items-center justify-between gap-gutter-sm pt-gutter-xs border-t border-light-outline-variant">
                  <span className="font-label text-label-md text-light-on-surface-variant">
                    {dict.results.splitSaltBadge}
                  </span>
                  <span className="font-mono text-mono-lg text-light-primary tabular-nums shrink-0">
                    {alt.pricePerUnit != null
                      ? `${formatInr(alt.pricePerUnit)}/${altUnit}`
                      : dict.common.priceNotAvailable}
                  </span>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-title text-title-md text-light-on-surface">
                  {alt.brand}
                </span>
                <span className="font-mono text-mono-lg text-light-primary tabular-nums shrink-0">
                  {alt.pricePerUnit != null
                    ? `${formatInr(alt.pricePerUnit)}/${altUnit}`
                    : dict.common.priceNotAvailable}
                </span>
              </div>
            )}
          </div>
        );
      })}
    </article>
  );
}
