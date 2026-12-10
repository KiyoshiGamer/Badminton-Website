const form = document.getElementById("loginForm");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const emailError = document.getElementById("emailError");
const passwordError = document.getElementById("passwordError");
const formAlert = document.getElementById("formAlert");
const togglePasswordBtn = document.getElementById("togglePassword");
const submitBtn = document.getElementById("submitBtn");
const submitBtnText = document.getElementById("submitBtnText");
const forgotPasswordBtn = document.getElementById("forgotPasswordBtn");
const signupBtn = document.getElementById("signupBtn");
const socialButtons = document.querySelectorAll("[data-provider]");

function showAlert(message, type) {
  formAlert.textContent = message;
  formAlert.className = `alert alert--${type}`;
  formAlert.hidden = false;
}

function clearAlert() {
  formAlert.hidden = true;
  formAlert.textContent = "";
}

function setFieldValidity(input, errorEl, message) {
  if (message) {
    errorEl.textContent = message;
    input.classList.add("invalid");
    input.setAttribute("aria-invalid", "true");
    return false;
  }
  errorEl.textContent = "";
  input.classList.remove("invalid");
  input.setAttribute("aria-invalid", "false");
  return true;
}

function validateEmail() {
  const value = emailInput.value.trim();
  if (!value) {
    return setFieldValidity(emailInput, emailError, "Email address is required.");
  }
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(value)) {
    return setFieldValidity(emailInput, emailError, "Enter a valid email address.");
  }
  return setFieldValidity(emailInput, emailError, "");
}

function validatePassword() {
  const value = passwordInput.value;
  if (!value.trim()) {
    return setFieldValidity(passwordInput, passwordError, "Password is required.");
  }
  if (value.length < 6) {
    return setFieldValidity(passwordInput, passwordError, "Password must be at least 6 characters.");
  }
  return setFieldValidity(passwordInput, passwordError, "");
}

togglePasswordBtn.addEventListener("click", () => {
  const isHidden = passwordInput.type === "password";
  passwordInput.type = isHidden ? "text" : "password";
  togglePasswordBtn.textContent = isHidden ? "Hide" : "Show";
  togglePasswordBtn.setAttribute("aria-pressed", String(isHidden));
  togglePasswordBtn.setAttribute("aria-label", isHidden ? "Hide password" : "Show password");
});

emailInput.addEventListener("input", () => {
  if (emailError.textContent) validateEmail();
});

emailInput.addEventListener("blur", () => {
  if (emailInput.value.trim()) validateEmail();
});

passwordInput.addEventListener("input", () => {
  if (passwordError.textContent) validatePassword();
});

passwordInput.addEventListener("blur", () => {
  if (passwordInput.value) validatePassword();
});

const rememberMeInput = document.getElementById("rememberMe");

const LOGIN_ENDPOINT = "/api/auth/login";
const DEFAULT_REDIRECT_URL = "dashboard.html";
const REQUEST_TIMEOUT_MS = 10000;

function setSubmitting(isSubmitting) {
  submitBtn.disabled = isSubmitting;
  const label = isSubmitting ? "Signing in..." : "Sign In";
  if (submitBtnText) {
    submitBtnText.textContent = label;
  } else {
    submitBtn.textContent = label;
  }
  form.setAttribute("aria-busy", String(isSubmitting));
  submitBtn.setAttribute("aria-busy", String(isSubmitting));
}

function getSafeRedirectUrl(data) {
  const url = data && typeof data.redirectUrl === "string" ? data.redirectUrl : "";
  return url.startsWith("/") && !url.startsWith("//") ? url : null;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (submitBtn.disabled) return;
  clearAlert();

  const isEmailValid = validateEmail();
  const isPasswordValid = validatePassword();
  if (!isEmailValid || !isPasswordValid) {
    showAlert("Please fix the highlighted fields before signing in.", "error");
    (!isEmailValid ? emailInput : passwordInput).focus();
    return;
  }

  setSubmitting(true);
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(LOGIN_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      signal: controller.signal,
      body: JSON.stringify({
        email: emailInput.value.trim(),
        password: passwordInput.value,
        rememberMe: Boolean(rememberMeInput && rememberMeInput.checked),
      }),
    });

    if (response.ok) {
      const data = await response.json().catch(() => ({}));
      showAlert("Signed in successfully.", "success");
      const redirectUrl = getSafeRedirectUrl(data) || DEFAULT_REDIRECT_URL;
      if (typeof window !== "undefined" && window.location) {
        window.location.assign(redirectUrl);
      }
      return;
    }

    if (response.status === 401 || response.status === 403) {
      showAlert("Invalid email or password.", "error");
      return;
    }

    if (response.status === 429) {
      showAlert("Too many sign-in attempts. Please wait a moment and try again.", "error");
      return;
    }

    showAlert("Unable to sign in right now. Please check your connection and try again.", "error");
  } catch (_err) {
    showAlert("Unable to sign in right now. Please check your connection and try again.", "error");
  } finally {
    clearTimeout(timeoutId);
    setSubmitting(false);
  }
});

forgotPasswordBtn.addEventListener("click", () => {
  const email = emailInput.value.trim();
  if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showAlert(`Password reset instructions would be sent to ${email}.`, "success");
  } else {
    showAlert("Enter your email address above, then click Forgot password.", "error");
    emailInput.focus();
  }
});

signupBtn.addEventListener("click", () => {
  showAlert("Membership registration is not wired to a backend yet.", "success");
});

socialButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const provider = btn.getAttribute("data-provider");
    showAlert(`${provider} sign-in requires an OAuth backend integration.`, "success");
  });
});
