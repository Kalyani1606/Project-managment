/**
 * Validates whether an email belongs to Gmail or a recognized academic / college domain.
 */
export function validateCollegeEmail(email: string): { isValid: boolean; error?: string } {
  if (!email || typeof email !== "string") {
    return { isValid: false, error: "Email address is required" };
  }

  const trimmed = email.trim().toLowerCase();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailRegex.test(trimmed)) {
    return { isValid: false, error: "Please enter a valid email address format" };
  }

  const [, domain] = trimmed.split("@");

  // Allow Gmail addresses and recognized academic domains
  const isGmail = domain === "gmail.com" || domain === "googlemail.com";

  // Block other generic consumer domains unless academic
  const blockedPublicDomains = [
    "yahoo.com",
    "hotmail.com",
    "outlook.com",
    "aol.com",
    "icloud.com",
    "mail.com",
    "protonmail.com",
    "zoho.com",
    "yandex.com",
  ];

  if (!isGmail && blockedPublicDomains.includes(domain)) {
    return {
      isValid: false,
      error: `Please enter your Gmail (@gmail.com) or institutional college email (e.g. @rvce.edu.in, @campus.edu, @college.ac.in). Accounts like @${domain} are not supported.`,
    };
  }

  // Check for academic domain suffixes or keywords
  const isAcademic =
    isGmail ||
    domain.endsWith(".edu") ||
    domain.endsWith(".ac.in") ||
    domain.endsWith(".edu.in") ||
    domain.endsWith(".ac.uk") ||
    domain.endsWith(".edu.au") ||
    domain.endsWith(".ac") ||
    domain.includes("college") ||
    domain.includes("campus") ||
    domain.includes("univ") ||
    domain.includes("institute") ||
    domain.includes("engg") ||
    domain.includes("academy") ||
    domain.includes(".school") ||
    domain.endsWith(".org"); // allowed for educational trusts/colleges

  if (!isAcademic) {
    return {
      isValid: false,
      error: "Please use your Gmail (@gmail.com) or authorized college email address (e.g. .edu, .ac.in, .edu.in).",
    };
  }

  return { isValid: true };
}
