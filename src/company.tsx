import Image from "next/image";

export { DEFAULT_COMPANY_NAME } from "./company-name";
export const SOFTWARE_PROVIDER = "Systemaura Solutions";

export function CompanyLogo({
  logo,
  size = 23,
}: {
  logo?: string;
  size?: number;
}) {
  return logo ? (
    <Image
      className="company-logo"
      src={logo}
      alt=""
      width={size}
      height={size}
      unoptimized
    />
  ) : (
    <svg
      className="company-logo"
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="currentColor"
    >
      <path d="M3 15C4 8 12 4 25 2c-2 4-6 6-12 8-5 2-8 4-10 5Z" />
      <path d="M2 24c1-6 6-9 12-12 6-2 11-5 16-9-1 6-6 11-14 14-6 2-10 4-14 7Z" />
      <path d="M8 30c2-5 7-7 12-9 5-2 8-4 10-7-1 8-9 14-22 16Z" />
    </svg>
  );
}
