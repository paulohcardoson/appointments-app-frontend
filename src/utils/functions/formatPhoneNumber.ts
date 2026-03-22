export function formatPhoneNumber(phoneNumber: string) {
	const ddd = phoneNumber.slice(3, 5);
	const firstPart = phoneNumber.slice(5, 10);
	const secondPart = phoneNumber.slice(10, 14);

	return `(${ddd}) ${firstPart}-${secondPart}`;
}
