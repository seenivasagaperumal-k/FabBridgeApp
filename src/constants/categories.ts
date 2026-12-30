export interface ManufacturingCategory {
  id: string;
  name: string;
  icon: string;
  description: string;
  aliases: string[];
  subcategories: string[];
}

export const MANUFACTURING_CATEGORIES: ManufacturingCategory[] = [
  {
    id: 'cnc-machining',
    name: 'CNC Machining',
    icon: '⚙️',
    description: 'Precision CNC milling, turning, and machined metal/plastic components',
    aliases: ['CNC Machining', 'CNC', 'Machining'],
    subcategories: [
      'CNC Parts',
      'Precision Metal Components',
      'Milling & Turning',
      'Multi-Axis Machining',
      'Other CNC Machining',
    ],
  },
  {
    id: 'sheet-metal-fabrication',
    name: 'Sheet Metal & Fabrication',
    icon: '🏗️',
    description: 'Laser cutting, sheet metal bending, frames, boxes, and structural fabrication',
    aliases: ['Sheet Metal & Fabrication', 'Sheet Metal', 'Fabrication'],
    subcategories: [
      'Metal Frames',
      'Sheet Metal Boxes',
      'Laser-Cut Parts',
      'Enclosures & Chassis',
      'Welding & Assembly',
      'Other Sheet Metal & Fabrication',
    ],
  },
  {
    id: 'laser-cutting',
    name: 'Laser Cutting',
    icon: '⚡',
    description: 'High-precision 2D/3D laser cutting for sheet metals, tubes, and acrylics',
    aliases: ['Laser Cutting'],
    subcategories: [
      'Sheet Metal Laser Cutting',
      'Tube & Pipe Laser Cutting',
      'Acrylic & Plastic Laser Cutting',
      'Laser-Cut Parts',
      'Other Laser Cutting',
    ],
  },
  {
    id: 'injection-moulding',
    name: 'Injection Moulding',
    icon: '🧱',
    description: 'Custom injection moulding, plastic components, and tooling dies',
    aliases: ['Injection Moulding', 'Plastic Moulding', 'Plastic', 'Plastic Manufacturing'],
    subcategories: [
      'Injection-Moulded Parts',
      'Plastic Components',
      'Mould Tooling & Dies',
      'Blow Moulding',
      'Other Injection Moulding',
    ],
  },
  {
    id: '3d-printing',
    name: '3D Printing',
    icon: '🖨️',
    description: 'Rapid prototyping, additive manufacturing, SLA, SLS, and functional parts',
    aliases: ['3D Printing', 'Additive Manufacturing'],
    subcategories: [
      'Rapid Prototyping',
      '3D-Printed Parts',
      'Functional Prototyping',
      'Metal 3D Printing',
      'Other 3D Printing',
    ],
  },
  {
    id: 'electronics',
    name: 'Electronics',
    icon: '🔌',
    description: 'Circuit boards, electronic components, consumer devices, and sub-assemblies',
    aliases: ['Electronics'],
    subcategories: [
      'Mobile Phones',
      'Laptops',
      'Televisions',
      'Electronic Components',
      'Circuit Boards',
      'Sensors & Modules',
      'Other Electronics',
    ],
  },
  {
    id: 'electrical',
    name: 'Electrical',
    icon: '💡',
    description: 'Control panels, wiring harnesses, transformers, switchgear, and power units',
    aliases: ['Electrical'],
    subcategories: [
      'Control Panels',
      'Wiring Harnesses',
      'Transformers & Switchgear',
      'Power Supplies & Inverters',
      'Motors & Actuators',
      'Other Electrical',
    ],
  },
  {
    id: 'mechanical-components',
    name: 'Mechanical Components',
    icon: '🔩',
    description: 'Gears, shafts, valves, pumps, bearings, fasteners, and power transmission',
    aliases: ['Mechanical Components', 'Mechanical'],
    subcategories: [
      'Gears & Shafts',
      'Fasteners & Hardware',
      'Valves & Pumps',
      'Bearings & Bushings',
      'Hydraulic & Pneumatic Parts',
      'Other Mechanical',
    ],
  },
  {
    id: 'packaging',
    name: 'Packaging',
    icon: '📦',
    description: 'Corrugated boxes, custom crating, protective foam, and industrial packaging',
    aliases: ['Packaging'],
    subcategories: [
      'Corrugated Boxes',
      'Industrial Packaging',
      'Custom Crating & Foam',
      'Protective Packaging',
      'Other Packaging',
    ],
  },
  {
    id: 'textile-fabric',
    name: 'Textile / Fabric',
    icon: '🧵',
    description: 'Fabric manufacturing, weaving, knitting, dyeing, technical textiles, and apparel production',
    aliases: ['Textile / Fabric', 'Textile', 'Fabric', 'Textile & Fabric', 'Fabric Manufacturing'],
    subcategories: [
      'Fabric Manufacturing',
      'Custom Weaving & Knitting',
      'Dyeing & Finishing',
      'Technical Textiles',
      'Garment & Apparel Production',
      'Other Textile / Fabric',
    ],
  },
  {
    id: 'other-manufacturing',
    name: 'Other Manufacturing',
    icon: '🏭',
    description: 'Custom manufacturing, prototyping, assembly services, and general fabrication',
    aliases: ['Other Manufacturing', 'Other', 'General'],
    subcategories: [
      'Custom Manufacturing',
      'Prototyping',
      'Assembly Services',
      'Surface Finishing & Coating',
      'Other',
    ],
  },
];

export const ADMIN_EMAIL = 'ganesh12@gmail.com';

export function getCategoryByNameOrAlias(name?: string | null): ManufacturingCategory | null {
  if (!name || typeof name !== 'string') return null;
  const clean = name.trim().toLowerCase();
  for (const cat of MANUFACTURING_CATEGORIES) {
    if (cat.name.toLowerCase() === clean) return cat;
    if (cat.aliases.some((a) => a.toLowerCase() === clean)) return cat;
  }
  return null;
}

export function getSubcategoriesForCategory(categoryName: string): string[] {
  const cat = getCategoryByNameOrAlias(categoryName);
  return cat ? cat.subcategories : [];
}

export function matchCategory(reqCategory?: string | null, targetCategoryName?: string | null): boolean {
  if (!targetCategoryName || targetCategoryName === 'all') return true;
  if (!reqCategory) return false;

  const targetCat = getCategoryByNameOrAlias(targetCategoryName);
  if (!targetCat) {
    return reqCategory.trim().toLowerCase() === targetCategoryName.trim().toLowerCase();
  }

  const reqCat = getCategoryByNameOrAlias(reqCategory);
  if (reqCat && reqCat.id === targetCat.id) return true;

  const cleanReq = reqCategory.trim().toLowerCase();
  return targetCat.aliases.some((a) => a.toLowerCase() === cleanReq);
}

export function getCanonicalCategoryName(categoryName?: string | null): string {
  const cat = getCategoryByNameOrAlias(categoryName);
  return cat ? cat.name : categoryName || 'Uncategorized';
}

export function getCategoryIcon(categoryName?: string | null): string {
  const cat = getCategoryByNameOrAlias(categoryName);
  return cat ? cat.icon : '🏷️';
}

export function extractSpecializations(userData: Record<string, any> | null | undefined): string[] {
  if (!userData || typeof userData !== 'object') return [];

  const rawValues: string[] = [];
  const pushValue = (val: any) => {
    if (Array.isArray(val)) {
      val.forEach(pushValue);
    } else if (typeof val === 'string') {
      val.split(',').forEach((part) => {
        const trimmed = part.trim();
        if (trimmed) rawValues.push(trimmed);
      });
    }
  };

  pushValue(userData.specializations);
  pushValue(userData.specialization);
  pushValue(userData.registeredSpecializations);
  pushValue(userData.categories);

  const seen = new Set<string>();
  const result: string[] = [];
  rawValues.forEach((item) => {
    const canonical = getCanonicalCategoryName(item);
    const key = canonical.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(canonical);
    }
  });
  return result;
}

export function isAdminAccount(userData: Record<string, any> | null | undefined, email?: string | null): boolean {
  if (email && email.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase()) return true;
  if (!userData) return false;
  const role = String(userData.role || '').trim().toLowerCase();
  const userType = String(userData.userType || '').trim().toLowerCase();
  return role === 'admin' || userType === 'admin';
}

export function isCompanyAccount(userData: Record<string, any> | null | undefined): boolean {
  if (!userData || typeof userData !== 'object') return false;
  const userType = String(userData.userType || '').trim().toLowerCase();
  const role = String(userData.role || '').trim().toLowerCase();
  if (role === 'admin' || userType === 'admin') return false;

  return (
    userType === 'company' ||
    userType === 'manufacturer' ||
    role === 'company' ||
    role === 'manufacturer' ||
    role === 'service provider'
  );
}

export function isApprovedActiveCompany(userData: Record<string, any> | null | undefined): boolean {
  if (!isCompanyAccount(userData) || !userData) return false;
  if (
    userData.suspended === true ||
    userData.isSuspended === true ||
    userData.active === false ||
    userData.isActive === false
  ) {
    return false;
  }

  const status = String(userData.status || '').trim().toLowerCase();
  if (['pending', 'rejected', 'suspended', 'inactive', 'disabled', ''].includes(status)) {
    return false;
  }
  if (status === 'approved') return userData.verified === true;
  if (status === 'active') return userData.verified !== false;
  return false;
}

export function companyMatchesCategory(
  userData: Record<string, any> | null | undefined,
  requirementCategory?: string | null
): boolean {
  if (!requirementCategory || typeof requirementCategory !== 'string') return false;
  const cleanReqCategory = requirementCategory.trim();
  if (!cleanReqCategory || cleanReqCategory.toLowerCase() === 'all') return false;

  const specializations = extractSpecializations(userData);
  if (specializations.length === 0) return false;
  return specializations.some((spec) => spec && spec.toLowerCase() !== 'all' && matchCategory(cleanReqCategory, spec));
}
