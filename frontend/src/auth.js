(function () {
  "use strict";

  const { Api, Auth, $, $$, safeNext, errorText } = window.FlipApp;

  const form = $("#authForm");
  const notice = $("#notice");
  const submitBtn = $("#submitBtn");
  const submitLabel = $("#submitLabel");
  const mode = document.body.dataset.form;

  const params = new URLSearchParams(location.search);
  const next = safeNext(params.get("next"), "dashboard.html");

  if (Auth.isLoggedIn() && !params.get("expired")) {
    location.replace("dashboard.html");
    return;
  }

  function showNotice(msg, type = "error") {
    const tones = {
      error: "border-rose-500/30 bg-rose-500/10 text-rose-300",
      info: "border-actext/30 bg-actext/10 text-actext",
    };

    notice.className =
      "mt-6 rounded-xl border px-4 py-3 text-sm " + tones[type];

    notice.textContent = msg;
  }

  function hideNotice() {
    notice.className =
      "mt-6 hidden rounded-xl border px-4 py-3 text-sm";
  }

  function setError(name, message) {
    const input = $("#" + name);
    const out = $('[data-error-for="' + name + '"]');

    if (input) {
      input.setAttribute("aria-invalid", message ? "true" : "false");
    }

    if (out) {
      out.textContent = message || "";
      out.classList.toggle("hidden", !message);
    }
  }

  function clearErrors() {
    $$("[data-error-for]").forEach((el) =>
      setError(el.dataset.errorFor, "")
    );
  }

  if (params.get("expired")) {
    showNotice(
      "Sesi kamu telah berakhir. Silakan login kembali.",
      "info"
    );
  }

  // Toggle password
  $$("[data-toggle-password]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const input = $("#" + btn.dataset.togglePassword);
      const show = input.type === "password";

      input.type = show ? "text" : "password";

      btn.setAttribute(
        "aria-label",
        show ? "Sembunyikan password" : "Tampilkan password"
      );
    })
  );

  // Validasi form
  function validate(values) {
    const errors = {};

    if (mode === "register" && !values.name) {
      errors.name = "Nama wajib diisi.";
    }

    if (mode === "register" && values.name.length > 255) {
      errors.name = "Nama maksimal 255 karakter.";
    }

    if (!values.email) {
      errors.email = "Email wajib diisi.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
      errors.email = "Format email tidak valid.";
    }

    if (!values.password) {
      errors.password = "Password wajib diisi.";
    } else if (mode === "register" && values.password.length < 8) {
      errors.password = "Password minimal 8 karakter.";
    }

    if (
      mode === "register" &&
      values.password_confirmation !== values.password
    ) {
      errors.password_confirmation =
        "Konfirmasi password tidak sama.";
    }

    return errors;
  }

  // =====================================
  // LOADING STATE BUTTON
  // =====================================

  function setLoading(isLoading) {
    submitBtn.disabled = isLoading;

    if (isLoading) {
      submitBtn.setAttribute("aria-busy", "true");

      submitLabel.textContent =
        mode === "login" ? "Memproses..." : "Mendaftarkan...";

      // Membuat spinner
      if (!$("#submitSpinner")) {
        const spinner = document.createElement("span");

        spinner.id = "submitSpinner";
        spinner.className =
          "inline-block h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white";

        spinner.setAttribute("aria-hidden", "true");

        submitBtn.prepend(spinner);
      }
    } else {
      submitBtn.removeAttribute("aria-busy");

      submitLabel.textContent =
        mode === "login" ? "Masuk" : "Daftar";

      const spinner = $("#submitSpinner");

      if (spinner) {
        spinner.remove();
      }
    }
  }

  // =====================================
  // SUBMIT FORM
  // =====================================

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    // Mencegah request berulang
    if (submitBtn.disabled) return;

    hideNotice();
    clearErrors();

    const values = {};

    new FormData(form).forEach((v, k) => {
      values[k] = typeof v === "string" ? v.trim() : v;
    });

    // Password tidak boleh di-trim
    ["password", "password_confirmation"].forEach((k) => {
      if (form.elements[k]) {
        values[k] = form.elements[k].value;
      }
    });

    // Validasi
    const errors = validate(values);

    if (Object.keys(errors).length) {
      Object.entries(errors).forEach(([k, m]) =>
        setError(k, m)
      );

      const first = $("[aria-invalid='true']");

      if (first) first.focus();

      return;
    }

    // Aktifkan loading
    setLoading(true);

    try {
      if (mode === "login") {
        await Api.login(values.email, values.password);
      } else {
        await Api.register({
          name: values.name,
          email: values.email,
          password: values.password,
        });
      }

      // Berhasil: pindah halaman
      location.href = next;

    } catch (err) {
      if (err.status === 422 && err.errors) {
        Object.entries(err.errors).forEach(([k, msgs]) =>
          setError(k, [].concat(msgs)[0])
        );

        showNotice(
          err.message && err.message !== "Validation error"
            ? err.message
            : "Periksa kembali isian formulir."
        );

      } else {
        showNotice(errorText(err));
      }

      // Matikan loading jika gagal
      setLoading(false);
    }
  });

})();
