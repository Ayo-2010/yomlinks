<script setup lang="ts">
import {
  Activity, AlertCircle, AlertTriangle, Archive, ArrowDown, ArrowDownRight, ArrowLeft, ArrowRight, ArrowUp, ArrowUpDown, ArrowUpRight,
  AtSign, Award, BadgeCheck, BadgePercent, Ban, Banknote, Barcode, BatteryCharging, Bell, BookOpen, Boxes, Building2, Cable, Calendar, Camera,
  ChartColumn, ChartPie, Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, CircleAlert, CircleCheck, CircleDollarSign,
  CircleHelp, CirclePlus, CircleX, ClipboardCheck, ClipboardList, Clock, Cloud, Copy, CornerDownRight, Cpu, CreditCard, Download, Ellipsis,
  ExternalLink, Eye, EyeOff, Fan, FileCheck, FileText, Filter, Fingerprint, Flame, FolderTree, Gamepad2, Gauge, GitCompareArrows, Globe,
  GripVertical, HandCoins, HardDrive, HardDriveDownload, Headset, Heart, HeartHandshake, History, Image, ImagePlus, Inbox, Info, KeyRound,
  Keyboard, Landmark, Laptop, Layers, LayoutDashboard, LifeBuoy, ListFilter, LoaderCircle, Lock, LogOut, Mail, MailCheck, MapPin, Maximize2,
  Megaphone, MemoryStick, Menu, MessageCircle, MessageSquare, MessageSquareQuote, MessagesSquare, Minus, Monitor, MonitorSmartphone,
  MoreHorizontal, Mouse, Network, Newspaper, Package, Palette, PanelLeft, PcCase, Pencil, Percent, Phone, Plug, Plus, Power, Printer,
  Projector, QrCode, Quote, Radar, Receipt, RefreshCw, Reply, RotateCcw, Router, Save, ScanLine, Search, SearchX, Send, Server, Settings, Settings2,
  Shield, ShieldAlert, ShieldCheck, ShoppingBag, ShoppingCart, SlidersHorizontal, Smartphone, Speaker, Sparkles, Star, Store, Tag, Tags,
  ThumbsUp, Timer, Trash2, TrendingDown, TrendingUp, Truck, Upload, Usb, User, UserCog, UserPlus, UserRound, Users, Wallet, Warehouse,
  Webcam, Wifi, Wrench, X, XCircle, Zap, ZoomIn
} from '@lucide/vue'

/** Curated icon set — keeps the client bundle small while covering every icon used in content, services and categories. */
const ICONS: Record<string, Component> = {
  Activity, AlertCircle, AlertTriangle, Archive, ArrowDown, ArrowDownRight, ArrowLeft, ArrowRight, ArrowUp, ArrowUpDown, ArrowUpRight,
  AtSign, Award, BadgeCheck, BadgePercent, Ban, Banknote, Barcode, BatteryCharging, Bell, BookOpen, Boxes, Building2, Cable, Calendar, Camera,
  ChartColumn, ChartPie, Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, CircleAlert, CircleCheck, CircleDollarSign,
  CircleHelp, CirclePlus, CircleX, ClipboardCheck, ClipboardList, Clock, Cloud, Copy, CornerDownRight, Cpu, CreditCard, Download, Ellipsis,
  ExternalLink, Eye, EyeOff, Fan, FileCheck, FileText, Filter, Fingerprint, Flame, FolderTree, Gamepad2, Gauge, GitCompareArrows, Globe,
  GripVertical, HandCoins, HardDrive, HardDriveDownload, Headset, Heart, HeartHandshake, History, Image, ImagePlus, Inbox, Info, KeyRound,
  Keyboard, Landmark, Laptop, Layers, LayoutDashboard, LifeBuoy, ListFilter, LoaderCircle, Lock, LogOut, Mail, MailCheck, MapPin, Maximize2,
  Megaphone, MemoryStick, Menu, MessageCircle, MessageSquare, MessageSquareQuote, MessagesSquare, Minus, Monitor, MonitorSmartphone,
  MoreHorizontal, Mouse, Network, Newspaper, Package, Palette, PanelLeft, PcCase, Pencil, Percent, Phone, Plug, Plus, Power, Printer,
  Projector, QrCode, Quote, Radar, Receipt, RefreshCw, Reply, RotateCcw, Router, Save, ScanLine, Search, SearchX, Send, Server, Settings, Settings2,
  Shield, ShieldAlert, ShieldCheck, ShoppingBag, ShoppingCart, SlidersHorizontal, Smartphone, Speaker, Sparkles, Star, Store, Tag, Tags,
  ThumbsUp, Timer, Trash2, TrendingDown, TrendingUp, Truck, Upload, Usb, User, UserCog, UserPlus, UserRound, Users, Wallet, Warehouse,
  Webcam, Wifi, Wrench, X, XCircle, Zap, ZoomIn
}

const props = withDefaults(defineProps<{ name?: string | null; size?: number | string; strokeWidth?: number }>(), {
  name: 'CircleHelp',
  size: 20,
  strokeWidth: 1.9
})

const icon = computed(() => ICONS[props.name || ''] ?? CircleHelp)
</script>

<template>
  <component :is="icon" :size="size" :stroke-width="strokeWidth" aria-hidden="true" class="shrink-0" />
</template>
