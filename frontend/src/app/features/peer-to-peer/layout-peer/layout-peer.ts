import { Component } from '@angular/core';
import {
    RouterLink,
    RouterLinkActive,
    RouterOutlet
} from '@angular/router';

@Component({
    selector: 'app-layout-peer',
    imports: [
        RouterLink,
        RouterLinkActive,
        RouterOutlet
    ],
    templateUrl: './layout-peer.html',
    styleUrl: './layout-peer.less'
})
export class LayoutPeer {

}