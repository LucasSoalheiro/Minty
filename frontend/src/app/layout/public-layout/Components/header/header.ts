import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MobileButton } from './mobile-button';
import HeaderData from './data.json'
// header links
const LINKS = HeaderData;

@Component({
  imports: [MobileButton, RouterLink],
  selector: 'app-header',
  styleUrl: './header.scss',
  templateUrl: './header.html',
})
export class Header {
  links = LINKS;
}
