import { CommonModule } from "@angular/common";
import { Component, output } from "@angular/core";
import { SharedMaterialModule } from "../../shared/shared-material.module";
import { RouterLink, RouterLinkActive } from "@angular/router";

interface NavItem {
    label: string;
    icon: string;
    route: string;
    badge?: string;
}

@Component({
    selector: 'app-sidebar',
    templateUrl: './sidebar.component.html',
    styleUrl: './sidebar.component.scss',
    imports: [SharedMaterialModule, CommonModule, RouterLink, RouterLinkActive],
    standalone: true
})

export class SidebarComponent {
    readonly navigated = output<void>();

    navItems: NavItem[] = [
        { label: 'Dashboard', icon: 'dashboard', route: '/dashboard' },
        { label: 'Users Directory', icon: 'people', route: '/users' },
        { label: 'Profile', icon: 'account_circle', route: '/profile' },
        { label: 'Tasks & Todo', icon: 'check_circle', route: '/todo' },
        { label: 'Expenses', icon: 'account_balance_wallet', route: '/expense' },
        { label: 'System Logs', icon: 'list_alt', route: '/logs' }
    ];
}
