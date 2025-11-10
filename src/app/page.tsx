"use client";

import {
  ChangeEvent,
  CSSProperties,
  useEffect,
  useMemo,
  useState,
} from "react";

type TypeScaleOption = {
  id: string;
  label: string;
  ratio: number;
  description: string;
};

type FontFamilyOption = {
  id: string;
  label: string;
  stack: string;
};

type FluidInputs = {
  minViewport: number;
  maxViewport: number;
  minFontSize: number;
  maxFontSize: number;
  steps: number;
  typeScaleId: string;
  customRatio: number;
  fontFamily: string;
  fontFamilyPresetId: string;
};

type FluidStep = {
  index: number;
  minFontSize: number;
  maxFontSize: number;
  slope: number;
  slopeVW: number;
  intercept: number;
  clamp: string;
  label: string;
  slug: string;
  ratioToPrevious: number | null;
  ratioDelta: number | null;
};

const TYPE_SCALES: TypeScaleOption[] = [
  {
    id: "minor-third",
    label: "Minor Third",
    ratio: 1.2,
    description: "Gentle growth, suited for body-heavy layouts.",
  },
  {
    id: "major-third",
    label: "Major Third",
    ratio: 1.25,
    description: "Balanced rhythm, common for product sites.",
  },
  {
    id: "perfect-fourth",
    label: "Perfect Fourth",
    ratio: 1.333,
    description: "Clear hierarchy for marketing and editorial.",
  },
  {
    id: "golden-ratio",
    label: "Golden Ratio",
    ratio: 1.618,
    description: "Dramatic scale with strong contrast.",
  },
  {
    id: "custom",
    label: "Custom",
    ratio: 1.0,
    description: "Set your own ratio to explore bespoke scales.",
  },
];

const FONT_FAMILIES: FontFamilyOption[] = [
  {
    id: "inter",
    label: "Inter",
    stack: "Inter, system-ui, sans-serif",
  },
  {
    id: "geist",
    label: "Geist Sans",
    stack: '"Geist Sans", system-ui, sans-serif',
  },
  {
    id: "work-sans",
    label: "Work Sans",
    stack: '"Work Sans", system-ui, sans-serif',
  },
  {
    id: "roboto",
    label: "Roboto",
    stack: "Roboto, system-ui, sans-serif",
  },
  {
    id: "serif",
    label: "Serif Stack",
    stack: 'Georgia, "Times New Roman", serif',
  },
  {
    id: "mono",
    label: "Mono Stack",
    stack: 'SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
  },
  {
    id: "custom",
    label: "Custom…",
    stack: "",
  },
];

const createDefaultStepLabels = (count: number) =>
  Array.from({ length: count }, (_, index) => `Step ${index + 1}`);

const slugifyLabel = (label: string, fallback: string) => {
  const slug = label
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
  return slug || fallback;
};

const initialState: FluidInputs = {
  minViewport: 320,
  maxViewport: 1440,
  minFontSize: 1.125,
  maxFontSize: 3.5,
  steps: 7,
  typeScaleId: "perfect-fourth",
  customRatio: 1.28,
  fontFamily: "Inter, system-ui, sans-serif",
  fontFamilyPresetId: "inter",
};

export default function Home() {
  return (
    <main style={styles.page}>
      <header style={styles.header}>
        <h1 style={styles.title}>Fluid Typography Generator</h1>
        <p style={styles.lead}>
          Define viewport and font size ranges, choose a type scale, and preview
          the generated clamp-based system.
        </p>
      </header>
      <FluidTypographyConfigurator />
    </main>
  );
}

function FluidTypographyConfigurator() {
  const [inputs, setInputs] = useState<FluidInputs>(initialState);
  const [previewViewport, setPreviewViewport] = useState<number>(
    (initialState.minViewport + initialState.maxViewport) / 2
  );
  const [previewStepIndex, setPreviewStepIndex] = useState<number>(0);
  const [codeTab, setCodeTab] = useState<"css" | "tailwind" | "tokens">("css");
  const [stepLabels, setStepLabels] = useState<string[]>(
    () => createDefaultStepLabels(initialState.steps)
  );

  useEffect(() => {
    setPreviewStepIndex((prev) =>
      Math.min(Math.max(prev, 0), Math.max(inputs.steps - 1, 0))
    );
  }, [inputs.steps]);

  useEffect(() => {
    setPreviewViewport((prev) =>
      Math.min(
        Math.max(prev, inputs.minViewport),
        inputs.maxViewport
      )
    );
  }, [inputs.minViewport, inputs.maxViewport]);

  useEffect(() => {
    setStepLabels((prev) => {
      if (inputs.steps === prev.length) {
        return prev;
      }
      if (inputs.steps > prev.length) {
        const additional = Array.from(
          { length: inputs.steps - prev.length },
          (_, offset) => `Step ${prev.length + offset + 1}`
        );
        return [...prev, ...additional];
      }
      return prev.slice(0, inputs.steps);
    });
  }, [inputs.steps]);

  const selectedScale = useMemo(() => {
    return (
      TYPE_SCALES.find((option) => option.id === inputs.typeScaleId) ||
      TYPE_SCALES[0]
    );
  }, [inputs.typeScaleId]);

  const ratio =
    selectedScale.id === "custom" ? inputs.customRatio : selectedScale.ratio;

  const validationMessage = useMemo(() => {
    if (inputs.minViewport < 0 || inputs.maxViewport < 0) {
      return "Viewport widths need to be positive numbers.";
    }
    if (inputs.minFontSize <= 0 || inputs.maxFontSize <= 0) {
      return "Font sizes must be greater than zero.";
    }
    if (inputs.minViewport >= inputs.maxViewport) {
      return "Minimum viewport must be smaller than maximum viewport.";
    }
    if (inputs.minFontSize >= inputs.maxFontSize) {
      return "Minimum font size must be smaller than maximum font size.";
    }
    if (inputs.steps < 2) {
      return "Steps should be at least 2 to form a scale.";
    }
    if (!Number.isFinite(ratio) || ratio <= 0) {
      return "Type scale ratio must be greater than zero.";
    }
    const ratioPower = Math.pow(ratio, inputs.steps - 1);
    if (!Number.isFinite(ratioPower)) {
      return "Type scale ratio is too large for the selected step count.";
    }
    const baseMaxAtMinViewport = inputs.minFontSize * ratioPower;
    if (baseMaxAtMinViewport <= 0) {
      return "Type scale calculation produced a non-positive size. Adjust the ratio.";
    }
    const scaleFactor = inputs.maxFontSize / baseMaxAtMinViewport;
    if (!Number.isFinite(scaleFactor) || scaleFactor <= 0) {
      return "Adjust the max font size or ratio so the final step remains positive.";
    }
    return "";
  }, [
    inputs.minViewport,
    inputs.maxViewport,
    inputs.minFontSize,
    inputs.maxFontSize,
    inputs.steps,
    ratio,
  ]);

  const derived = useMemo(() => {
    if (validationMessage) {
      return null;
    }

    const ratioPower = Math.pow(ratio, inputs.steps - 1);
    const baseMaxAtMinViewport = inputs.minFontSize * ratioPower;
    const scaleFactor = inputs.maxFontSize / baseMaxAtMinViewport;
    const viewportRange = inputs.maxViewport - inputs.minViewport;

    const stepList: FluidStep[] = Array.from(
      { length: inputs.steps },
      (_, index) => {
        const minFontSize = inputs.minFontSize * Math.pow(ratio, index);
        const maxFontSize = minFontSize * scaleFactor;
        const slope =
          viewportRange === 0 ? 0 : (maxFontSize - minFontSize) / viewportRange;
        const intercept = minFontSize - slope * inputs.minViewport;
        const slopeVW = slope * 100;
        const clamp = `clamp(${minFontSize.toFixed(
          3
        )}rem, ${intercept.toFixed(3)}rem + ${slopeVW.toFixed(
          3
        )}vw, ${maxFontSize.toFixed(3)}rem)`;

        const previousMinFontSize =
          index === 0
            ? null
            : inputs.minFontSize * Math.pow(ratio, index - 1);
        const ratioToPrevious =
          previousMinFontSize === null
            ? null
            : minFontSize / previousMinFontSize;
        const ratioDelta =
          ratioToPrevious === null ? null : ratioToPrevious - ratio;

        const rawLabel = stepLabels[index];
        const label =
          rawLabel && rawLabel.trim().length > 0
            ? rawLabel.trim()
            : `Step ${index + 1}`;
        const slug = slugifyLabel(label, `step-${index + 1}`);

        return {
          index,
          minFontSize,
          maxFontSize,
          slope,
          slopeVW,
          intercept,
          clamp,
          label,
          slug,
          ratioToPrevious,
          ratioDelta,
        };
      }
    );

    const clampList = stepList.map(
      (step) => `/* ${step.label} */\nfont-size: ${step.clamp};`
    );

    return {
      stepList,
      designToken: {
        typography: {
          settings: {
            minViewport: inputs.minViewport,
            maxViewport: inputs.maxViewport,
            typeScale: {
              id: selectedScale.id,
              ratio: ratio,
            },
            fontFamily: inputs.fontFamily,
          },
          steps: stepList.map((step) => ({
            step: step.index + 1,
            label: step.label,
            slug: step.slug,
            minFontSize: `${step.minFontSize.toFixed(3)}rem`,
            maxFontSize: `${step.maxFontSize.toFixed(3)}rem`,
            clamp: step.clamp,
          })),
        },
        preview: {
          fontFamily: inputs.fontFamily,
        },
      },
      clampList,
      tailwindSnippet: createTailwindSnippet(stepList),
    };
  }, [inputs, ratio, selectedScale.id, stepLabels, validationMessage]);

  const previewStep =
    derived && derived.stepList[previewStepIndex]
      ? derived.stepList[previewStepIndex]
      : null;
  const clampedPreviewViewport = Math.min(
    Math.max(previewViewport, inputs.minViewport),
    inputs.maxViewport
  );
  const previewFontSize = previewStep
    ? previewStep.intercept + previewStep.slope * clampedPreviewViewport
    : null;

  const handleNumberChange = (
    field: keyof FluidInputs,
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const value = Number.parseFloat(event.target.value);
    setInputs((prev) => ({
      ...prev,
      [field]: Number.isNaN(value) ? prev[field] : value,
    }));
  };

  const handleStepsChange = (event: ChangeEvent<HTMLInputElement>) => {
    const value = Number.parseInt(event.target.value, 10);
    setInputs((prev) => ({
      ...prev,
      steps: Number.isNaN(value) ? prev.steps : value,
    }));
  };

  const handleTypeScaleChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const nextId = event.target.value;
    setInputs((prev) => ({
      ...prev,
      typeScaleId: nextId,
    }));
  };

  const handleFontFamilyPresetChange = (
    event: ChangeEvent<HTMLSelectElement>
  ) => {
    const presetId = event.target.value;
    const preset =
      FONT_FAMILIES.find((option) => option.id === presetId) ??
      FONT_FAMILIES[0];
    setInputs((prev) => ({
      ...prev,
      fontFamilyPresetId: presetId,
      fontFamily:
        presetId === "custom" && prev.fontFamily
          ? prev.fontFamily
          : preset.stack || prev.fontFamily,
    }));
  };

  const handleFontFamilyChange = (event: ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setInputs((prev) => ({
      ...prev,
      fontFamily: value,
    }));
  };

  const handleStepLabelChange = (index: number, value: string) => {
    setStepLabels((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
  };

  return (
    <div style={styles.layout}>
      <section style={styles.card}>
        <h2 style={styles.sectionTitle}>Inputs</h2>
        <div style={styles.grid}>
          <NumericField
            label="Min viewport (px)"
            value={inputs.minViewport}
            min={0}
            step={1}
            onChange={(event) => handleNumberChange("minViewport", event)}
          />
          <NumericField
            label="Max viewport (px)"
            value={inputs.maxViewport}
            min={1}
            step={1}
            onChange={(event) => handleNumberChange("maxViewport", event)}
          />
          <NumericField
            label="Min font size (rem)"
            value={inputs.minFontSize}
            min={0.1}
            step={0.01}
            onChange={(event) => handleNumberChange("minFontSize", event)}
          />
          <NumericField
            label="Max font size (rem)"
            value={inputs.maxFontSize}
            min={0.1}
            step={0.01}
            onChange={(event) => handleNumberChange("maxFontSize", event)}
          />
          <NumericField
            label="Steps"
            value={inputs.steps}
            min={2}
            max={30}
            step={1}
            onChange={handleStepsChange}
          />
          <div style={styles.field}>
            <label style={styles.label} htmlFor="typeScale">
              Type scale
            </label>
            <select
              id="typeScale"
              value={inputs.typeScaleId}
              onChange={handleTypeScaleChange}
              style={styles.select}
            >
              {TYPE_SCALES.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
            <small style={styles.help}>
              {selectedScale.description} Ratio{" "}
              {selectedScale.id === "custom"
                ? inputs.customRatio.toFixed(3)
                : selectedScale.ratio.toFixed(3)}
            </small>
          </div>
          {selectedScale.id === "custom" ? (
            <NumericField
              label="Custom ratio"
              value={inputs.customRatio}
              min={0.1}
              step={0.01}
              onChange={(event) => handleNumberChange("customRatio", event)}
            />
          ) : null}
          <div style={styles.field}>
            <label style={styles.label} htmlFor="fontFamilyPreset">
              Font family
            </label>
            <select
              id="fontFamilyPreset"
              value={inputs.fontFamilyPresetId}
              onChange={handleFontFamilyPresetChange}
              style={styles.select}
            >
              {FONT_FAMILIES.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
            <small style={styles.help}>
              Current stack: {inputs.fontFamily || "—"}
            </small>
          </div>
          {inputs.fontFamilyPresetId === "custom" ? (
            <div style={styles.field}>
              <label style={styles.label} htmlFor="fontFamily">
                Custom font stack
              </label>
              <input
                id="fontFamily"
                type="text"
                value={inputs.fontFamily}
                onChange={handleFontFamilyChange}
                style={styles.input}
                placeholder='e.g. "Inter, system-ui, sans-serif"'
              />
            </div>
          ) : null}
        </div>
        <div style={styles.labelsBlock}>
          <div style={styles.labelsHeader}>
            <h3 style={styles.labelsTitle}>Step labels</h3>
            <small style={styles.help}>
              Rename steps to match semantic elements. These labels appear in
              previews and exports.
            </small>
          </div>
          <div style={styles.labelsGrid}>
            {stepLabels.map((label, index) => (
              <div key={index} style={styles.labelField}>
                <label
                  style={styles.smallLabel}
                  htmlFor={`stepLabel-${index}`}
                >
                  Step {index + 1}
                </label>
                <input
                  id={`stepLabel-${index}`}
                  type="text"
                  value={label}
                  onChange={(event) =>
                    handleStepLabelChange(index, event.target.value)
                  }
                  style={styles.input}
                  placeholder={`Step ${index + 1}`}
                />
              </div>
            ))}
          </div>
        </div>
        {validationMessage ? (
          <div style={styles.validation}>{validationMessage}</div>
        ) : null}
      </section>

      <section style={styles.card}>
        <h2 style={styles.sectionTitle}>Preview</h2>
        {derived && previewStep && previewFontSize !== null ? (
          <div>
            <div style={styles.previewControls}>
              <div style={styles.field}>
                <label style={styles.label} htmlFor="previewStep">
                  Preview step
                </label>
                <select
                  id="previewStep"
                  value={previewStepIndex}
                  onChange={(event) =>
                    setPreviewStepIndex(
                      Number.parseInt(event.target.value, 10)
                    )
                  }
                  style={styles.select}
                >
                  {derived.stepList.map((step) => (
                    <option key={step.index} value={step.index}>
                      Step {step.index + 1}
                    </option>
                  ))}
                </select>
              </div>
              <div style={styles.field}>
                <label style={styles.label} htmlFor="viewportSlider">
                  Preview viewport width: {clampedPreviewViewport.toFixed(0)}px
                </label>
                <input
                  id="viewportSlider"
                  type="range"
                  min={inputs.minViewport}
                  max={inputs.maxViewport}
                  value={clampedPreviewViewport}
                  onChange={(event) =>
                    setPreviewViewport(Number.parseInt(event.target.value, 10))
                  }
                  style={styles.slider}
                />
              </div>
            </div>
            <input
              type="text"
              readOnly
              value={`${previewStep.label}: font-size: ${previewStep.clamp};`}
              style={styles.previewClamp}
            />
            <article
              style={{
                ...styles.previewArticle,
                fontFamily: inputs.fontFamily,
              }}
            >
              <p style={styles.previewLabel}>{previewStep.label}</p>
              <h3
                style={{
                  ...styles.previewHeadline,
                  fontSize: `${previewFontSize.toFixed(3)}rem`,
                  fontFamily: inputs.fontFamily,
                }}
              >
                A Fluid Headline That Adapts as You Slide
              </h3>
              <p
                style={{
                  ...styles.previewBody,
                  fontFamily: inputs.fontFamily,
                }}
              >
                The font size above is generated using the clamp formula below.
                Scrub the slider to simulate different viewport widths and see
                the typography respond in real time.
              </p>
            </article>
          </div>
        ) : (
          <p style={styles.muted}>Preview will appear once inputs are valid.</p>
        )}
      </section>

      <section style={styles.card}>
        <h2 style={styles.sectionTitle}>Code Output</h2>
        {derived ? (
          <div>
            <div style={styles.tabList}>
              <button
                type="button"
                style={{
                  ...styles.tabButton,
                  ...(codeTab === "css" ? styles.tabButtonActive : undefined),
                }}
                onClick={() => setCodeTab("css")}
              >
                CSS
              </button>
              <button
                type="button"
                style={{
                  ...styles.tabButton,
                  ...(codeTab === "tailwind"
                    ? styles.tabButtonActive
                    : undefined),
                }}
                onClick={() => setCodeTab("tailwind")}
              >
                Tailwind
              </button>
              <button
                type="button"
                style={{
                  ...styles.tabButton,
                  ...(codeTab === "tokens"
                    ? styles.tabButtonActive
                    : undefined),
                }}
                onClick={() => setCodeTab("tokens")}
              >
                Tokens
              </button>
            </div>
            <div style={styles.tabPanel}>
              {codeTab === "css" ? (
                <CodeBlock
                  code={derived.clampList.join("\n\n")}
                  language="css"
                />
              ) : null}
              {codeTab === "tailwind" ? (
                <CodeBlock
                  code={derived.tailwindSnippet}
                  language="css"
                />
              ) : null}
              {codeTab === "tokens" ? (
                <CodeBlock
                  code={JSON.stringify(derived.designToken, null, 2)}
                  language="json"
                />
              ) : null}
            </div>
          </div>
        ) : (
          <p style={styles.muted}>
            When the inputs are valid, code snippets will be generated here.
          </p>
        )}
      </section>
    </div>
  );
}

type NumericFieldProps = {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
};

function NumericField({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: NumericFieldProps) {
  return (
    <div style={styles.field}>
      <label style={styles.label}>
        {label}
        <input
          type="number"
          value={value}
          min={min}
          max={max}
          step={step}
          onChange={onChange}
          style={styles.input}
        />
      </label>
    </div>
  );
}

type CodeBlockProps = {
  code: string;
  language?: string;
};

function CodeBlock({ code, language }: CodeBlockProps) {
  return (
    <pre style={styles.codeBlock}>
      <code data-language={language}>{code}</code>
    </pre>
  );
}

function createTailwindSnippet(steps: FluidStep[]) {
  const utilities = steps
    .map(
      (step) =>
        `/* ${step.label} */\n@utility ${step.slug} {\n  font-size: ${step.clamp};\n}`
    )
    .join("\n\n");

  return `/* Add to your globals.css (Tailwind CSS v4) */\n${utilities}`;
}

const styles: Record<string, CSSProperties> = {
  page: {
    fontFamily: "var(--font-sans, system-ui, -apple-system, Segoe UI, sans-serif)",
    padding: "3rem max(4vw, 1.5rem)",
    backgroundColor: "#0f172a",
    minHeight: "100vh",
    color: "#e2e8f0",
  },
  header: {
    maxWidth: "960px",
    margin: "0 auto 2.5rem",
    textAlign: "left",
  },
  title: {
    fontSize: "2.75rem",
    fontWeight: 600,
    marginBottom: "0.75rem",
  },
  lead: {
    fontSize: "1.125rem",
    lineHeight: 1.6,
    color: "#cbd5f5",
    maxWidth: "720px",
  },
  layout: {
    display: "grid",
    gap: "1.75rem",
    maxWidth: "1100px",
    margin: "0 auto",
  },
  card: {
    backgroundColor: "rgba(15, 23, 42, 0.72)",
    padding: "1.75rem",
    borderRadius: "1.25rem",
    border: "1px solid rgba(148, 163, 184, 0.15)",
    boxShadow: "0 20px 40px rgba(15, 23, 42, 0.35)",
    backdropFilter: "blur(12px)",
  },
  sectionTitle: {
    fontSize: "1.5rem",
    fontWeight: 600,
    marginBottom: "1rem",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
    gap: "1rem",
    marginBottom: "1rem",
  },
  field: {
    display: "flex",
    flexDirection: "column",
    gap: "0.5rem",
  },
  label: {
    fontWeight: 500,
    fontSize: "0.95rem",
    color: "#f1f5f9",
  },
  input: {
    width: "100%",
    backgroundColor: "rgba(15, 23, 42, 0.6)",
    border: "1px solid rgba(148, 163, 184, 0.3)",
    borderRadius: "0.75rem",
    padding: "0.6rem 0.75rem",
    color: "#f8fafc",
    fontSize: "0.95rem",
  },
  select: {
    width: "100%",
    backgroundColor: "rgba(15, 23, 42, 0.6)",
    border: "1px solid rgba(148, 163, 184, 0.3)",
    borderRadius: "0.75rem",
    padding: "0.6rem 0.75rem",
    color: "#f8fafc",
    fontSize: "0.95rem",
  },
  help: {
    fontSize: "0.75rem",
    color: "#cbd5f5",
  },
  labelsBlock: {
    marginTop: "1rem",
    display: "flex",
    flexDirection: "column",
    gap: "0.75rem",
  },
  labelsHeader: {
    display: "flex",
    flexDirection: "column",
    gap: "0.4rem",
  },
  labelsTitle: {
    fontSize: "1rem",
    fontWeight: 600,
    color: "#e2e8f0",
    margin: 0,
  },
  labelsGrid: {
    display: "grid",
    gap: "0.75rem",
    gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
  },
  labelField: {
    display: "flex",
    flexDirection: "column",
    gap: "0.4rem",
  },
  smallLabel: {
    fontWeight: 500,
    fontSize: "0.8rem",
    color: "#cbd5f5",
  },
  validation: {
    padding: "0.75rem 1rem",
    backgroundColor: "rgba(248, 113, 113, 0.12)",
    border: "1px solid rgba(248, 113, 113, 0.35)",
    borderRadius: "0.75rem",
    color: "#fecaca",
    fontSize: "0.9rem",
  },
  muted: {
    fontSize: "0.9rem",
    color: "#94a3b8",
  },
  slider: {
    width: "100%",
    margin: "0.5rem 0 0",
  },
  previewControls: {
    display: "grid",
    gap: "1rem",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    marginBottom: "1.25rem",
  },
  previewClamp: {
    width: "100%",
    backgroundColor: "rgba(15, 23, 42, 0.6)",
    border: "1px solid rgba(148, 163, 184, 0.3)",
    borderRadius: "0.75rem",
    padding: "0.75rem 1rem",
    color: "#f8fafc",
    fontSize: "0.9rem",
    fontFamily:
      'ui-monospace, SFMono-Regular, SFMono, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
    marginBottom: "1.25rem",
  },
  previewArticle: {
    background:
      "linear-gradient(135deg, rgba(79, 70, 229, 0.12), rgba(236, 72, 153, 0.12))",
    padding: "1.5rem",
    borderRadius: "1rem",
    border: "1px solid rgba(148, 163, 184, 0.25)",
  },
  previewLabel: {
    display: "inline-flex",
    alignSelf: "flex-start",
    padding: "0.2rem 0.6rem",
    borderRadius: "999px",
    backgroundColor: "rgba(94, 234, 212, 0.2)",
    color: "#0f172a",
    fontSize: "0.75rem",
    fontWeight: 600,
    marginBottom: "0.75rem",
    textTransform: "uppercase",
    letterSpacing: "0.05em",
  },
  previewHeadline: {
    fontWeight: 600,
    marginBottom: "0.75rem",
  },
  previewBody: {
    fontSize: "1rem",
    lineHeight: 1.7,
    color: "#cbd5f5",
  },
  codeBlock: {
    margin: 0,
    backgroundColor: "rgba(15, 23, 42, 0.6)",
    border: "1px solid rgba(148, 163, 184, 0.3)",
    borderRadius: "0.75rem",
    padding: "1rem",
    fontSize: "0.85rem",
    lineHeight: 1.7,
    overflowX: "auto",
    color: "#f8fafc",
  },
  tabList: {
    display: "grid",
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
    borderRadius: "0.75rem 0.75rem 0 0",
    overflow: "hidden",
    border: "1px solid rgba(148, 163, 184, 0.25)",
  },
  tabButton: {
    backgroundColor: "rgba(15, 23, 42, 0.6)",
    border: "none",
    color: "#cbd5f5",
    padding: "0.75rem 1rem",
    cursor: "pointer",
    fontWeight: 500,
    fontSize: "0.9rem",
    transition: "background-color 0.2s ease, color 0.2s ease",
  },
  tabButtonActive: {
    backgroundColor: "rgba(94, 234, 212, 0.2)",
    color: "#0f172a",
    boxShadow: "inset 0 1px 4px rgba(94, 234, 212, 0.3)",
  },
  tabPanel: {
    border: "1px solid rgba(148, 163, 184, 0.25)",
    borderTop: "none",
    borderRadius: "0 0 0.75rem 0.75rem",
    backgroundColor: "rgba(15, 23, 42, 0.6)",
    padding: "1.25rem",
  },
  subheading: {
    fontSize: "1rem",
    fontWeight: 600,
    marginBottom: "0.5rem",
    color: "#cbd5f5",
  },
};
