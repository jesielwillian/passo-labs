(() => {
    "use strict";
    const digitsOnly = (value) => String(value || "").replace(/\D/g, "");
    function formatPhone(value) {
        let digits = digitsOnly(value);
        if ((digits.length === 12 || digits.length === 13) && digits.startsWith("55"))
            digits = digits.slice(2);
        digits = digits.slice(0, 11);
        if (!digits)
            return "";
        if (digits.length <= 2)
            return `(${digits}`;
        const area = digits.slice(0, 2);
        const number = digits.slice(2);
        if (digits.length <= 7)
            return `(${area}) ${number}`;
        if (digits.length <= 10)
            return `(${area}) ${number.slice(0, 4)}-${number.slice(4)}`;
        return `(${area}) ${number.slice(0, 5)}-${number.slice(5)}`;
    }
    function formatCep(value) {
        const digits = digitsOnly(value).slice(0, 8);
        if (digits.length <= 5)
            return digits;
        return `${digits.slice(0, 5)}-${digits.slice(5)}`;
    }
    function countDigits(value) {
        return digitsOnly(value).length;
    }
    function caretFromDigitCount(value, digitCount) {
        if (digitCount <= 0)
            return 0;
        let seen = 0;
        for (let i = 0; i < value.length; i++) {
            if (/\d/.test(value[i]))
                seen++;
            if (seen >= digitCount)
                return i + 1;
        }
        return value.length;
    }
    function applyMask(input, type) {
        if (!(input instanceof HTMLInputElement))
            return;
        const maskType = type || input.dataset.inputMask;
        if (!maskType)
            return;
        input.dataset.inputMask = maskType;
        input.dataset.maskApplied = "true";
        if (maskType === "phone") {
            input.setAttribute("inputmode", "tel");
            input.setAttribute("maxlength", "15");
            if (!input.getAttribute("placeholder"))
                input.setAttribute("placeholder", "(00) 00000-0000");
            if (input.type !== "tel" && input.type !== "text")
                input.type = "tel";
        }
        else {
            input.setAttribute("inputmode", "numeric");
            input.setAttribute("maxlength", "9");
            if (!input.getAttribute("placeholder"))
                input.setAttribute("placeholder", "00000-000");
        }
        const formatter = maskType === "phone" ? formatPhone : formatCep;
        const formatted = formatter(input.value);
        if (formatted !== input.value)
            input.value = formatted;
        if (input.dataset.maskListener === "true")
            return;
        input.dataset.maskListener = "true";
        input.addEventListener("input", () => {
            const start = input.selectionStart ?? input.value.length;
            const digitsBeforeCaret = countDigits(input.value.slice(0, start));
            const next = formatter(input.value);
            input.value = next;
            const caret = caretFromDigitCount(next, digitsBeforeCaret);
            try {
                input.setSelectionRange(caret, caret);
            }
            catch (_) { }
        });
        input.addEventListener("paste", () => {
            requestAnimationFrame(() => {
                const next = formatter(input.value);
                input.value = next;
            });
        });
    }
    function detectAndApply(scope = document) {
        const selectors = [
            [
                "phone",
                'input[type="tel"], input[autocomplete="tel"], input[name*="phone" i], input[name*="telefone" i], input[name*="celular" i], input[id*="phone" i], input[id*="telefone" i], input[id*="celular" i]',
            ],
            [
                "cep",
                'input[autocomplete="postal-code"], input[name="cep" i], input[id*="cep" i], input[placeholder*="cep" i]',
            ],
        ];
        for (const [type, selector] of selectors) {
            if (scope instanceof Element && scope.matches(selector))
                applyMask(scope, type);
            if (scope.querySelectorAll)
                scope
                    .querySelectorAll(selector)
                    .forEach((input) => applyMask(input, type));
        }
    }
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", () => detectAndApply());
    }
    else {
        detectAndApply();
    }
    const observer = new MutationObserver((records) => {
        for (const record of records) {
            record.addedNodes.forEach((node) => {
                if (node.nodeType === Node.ELEMENT_NODE)
                    detectAndApply(node);
            });
        }
    });
    observer.observe(document.documentElement, {
        childList: true,
        subtree: true,
    });
})();

