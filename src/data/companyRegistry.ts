export const companyRegistry = [
 { id: 'tcs', name: 'TCS' },
 { id: 'infosys', name: 'Infosys' },
 { id: 'wipro', name: 'Wipro' },
 { id: 'accenture', name: 'Accenture' },
 { id: 'cognizant', name: 'Cognizant' },
 { id: 'razorpay', name: 'Razorpay' },
 { id: 'zomato', name: 'Zomato' },
 { id: 'amazon', name: 'Amazon' },
 { id: 'microsoft', name: 'Microsoft' },
 { id: 'flipkart', name: 'Flipkart' },
] as const

// Normalize display values without changing stored admin records.
export function adminCompanyName(value: string): string {
 const key = value.trim().toLowerCase()
 return companyRegistry.find(company => company.id === key || company.name.toLowerCase() === key)?.name ?? value.trim()
}
