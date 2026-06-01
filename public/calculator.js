(function () {
  const usd = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 6
  });

  const numberValue = (form, name) => {
    const value = Number.parseFloat(form.elements[name]?.value || "0");
    return Number.isFinite(value) && value > 0 ? value : 0;
  };

  const calculate = (model, inputTokens, outputTokens, cachedTokens) => {
    const billableInputTokens = Math.max(inputTokens - cachedTokens, 0);
    const input = (billableInputTokens / 1000000) * model.pricing.input_per_million;
    const cached = (cachedTokens / 1000000) * (model.pricing.cached_input_per_million || 0);
    const output = (outputTokens / 1000000) * model.pricing.output_per_million;
    return { input, cached, output, total: input + cached + output };
  };

  document.querySelectorAll("[data-calculator]").forEach((calculator) => {
    const model = JSON.parse(calculator.dataset.model);
    const form = calculator.querySelector("form");
    const output = {
      total: calculator.querySelector("[data-total]"),
      input: calculator.querySelector("[data-input-cost]"),
      cached: calculator.querySelector("[data-cached-cost]"),
      out: calculator.querySelector("[data-output-cost]"),
      thousand: calculator.querySelector("[data-thousand-cost]")
    };

    const render = () => {
      const result = calculate(
        model,
        numberValue(form, "inputTokens"),
        numberValue(form, "outputTokens"),
        numberValue(form, "cachedTokens")
      );

      output.total.textContent = usd.format(result.total);
      output.input.textContent = usd.format(result.input);
      output.cached.textContent = usd.format(result.cached);
      output.out.textContent = usd.format(result.output);
      output.thousand.textContent = usd.format(result.total * 1000);

      if (window.plausible) {
        window.plausible("Calculator Interaction", {
          props: {
            provider: model.provider,
            model: model.model
          }
        });
      }
    };

    form.addEventListener("input", render);
    render();
  });
})();
