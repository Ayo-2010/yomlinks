/** Badge class helpers shared by storefront order/repair tracking and admin tables. */

export function repairStatusBadge(status: string): string {
  switch (status) {
    case 'received':
      return 'badge-slate'
    case 'under_review':
    case 'device_received':
      return 'badge-blue'
    case 'diagnosing':
    case 'repairing':
      return 'badge-cyan'
    case 'awaiting_approval':
      return 'badge-amber'
    case 'ready_for_collection':
      return 'badge-violet'
    case 'completed':
      return 'badge-green'
    case 'cancelled':
      return 'badge-red'
    default:
      return 'badge-slate'
  }
}

export function orderStatusBadge(status: string): string {
  switch (status) {
    case 'pending':
      return 'badge-amber'
    case 'confirmed':
    case 'processing':
      return 'badge-blue'
    case 'ready_for_pickup':
      return 'badge-violet'
    case 'shipped':
      return 'badge-cyan'
    case 'delivered':
      return 'badge-green'
    case 'cancelled':
      return 'badge-red'
    default:
      return 'badge-slate'
  }
}

export function paymentStatusBadge(status: string): string {
  switch (status) {
    case 'paid':
      return 'badge-green'
    case 'unpaid':
      return 'badge-amber'
    case 'failed':
      return 'badge-red'
    case 'refunded':
      return 'badge-violet'
    default:
      return 'badge-slate'
  }
}

export function enquiryStatusBadge(status: string): string {
  switch (status) {
    case 'new':
      return 'badge-blue'
    case 'in_progress':
      return 'badge-amber'
    case 'responded':
      return 'badge-cyan'
    case 'resolved':
      return 'badge-green'
    case 'archived':
      return 'badge-slate'
    default:
      return 'badge-slate'
  }
}

export function testimonialStatusBadge(status: string): string {
  switch (status) {
    case 'approved':
      return 'badge-green'
    case 'pending':
      return 'badge-amber'
    case 'rejected':
      return 'badge-red'
    default:
      return 'badge-slate'
  }
}

/** Human label for an inventory movement / adjustment reason. */
export function movementReasonLabel(reason: string): string {
  const map: Record<string, string> = {
    restock: 'Restock',
    return: 'Customer return',
    damage: 'Damage / loss',
    correction: 'Stock correction',
    transfer: 'Transfer',
    other: 'Other',
    order_placed: 'Order placed',
    order_cancelled: 'Order cancelled',
    initial: 'Opening stock'
  }
  return map[reason] ?? reason.replace(/_/g, ' ')
}
