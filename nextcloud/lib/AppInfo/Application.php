<?php

declare(strict_types=1);

namespace OCA\Buildplans\AppInfo;

use OCP\AppFramework\App;

class Application extends App {
	public const APP_ID = 'buildplans';

	public function __construct(array $urlParams = []) {
		parent::__construct(self::APP_ID, $urlParams);
	}
}
