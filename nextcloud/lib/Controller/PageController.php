<?php

declare(strict_types=1);

namespace OCA\Buildplans\Controller;

use OCA\Buildplans\AppInfo\Application;
use OCP\App\IAppManager;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http;
use OCP\AppFramework\Http\Attribute\FrontpageRoute;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\Attribute\NoCSRFRequired;
use OCP\AppFramework\Http\ContentSecurityPolicy;
use OCP\AppFramework\Http\DataDisplayResponse;
use OCP\AppFramework\Http\EmptyContentSecurityPolicy;
use OCP\AppFramework\Http\TemplateResponse;
use OCP\IRequest;
use OCP\IURLGenerator;
use OCP\IUserSession;
use OCP\L10N\IFactory;
use OCP\Util;

/**
 * Shows the configurator. It runs in a frame, so that its styles and those of Nextcloud do not get in each other's way.
 * Projects and tasks go through WebDAV and CalDAV, straight from the browser. Only for somebody who is logged in.
 */
class PageController extends Controller {
	/** Share links hold the whole design after the #, so they open on the public site, without an account here. */
	private const SHARE = 'https://bvweerd.github.io/Buildplans/configurator/';
	/** A path that data() takes, to find out the address before it. */
	private const SAMPLE = 'gallery/index.html';
	private const TYPES = ['json' => 'application/json', 'yaml' => 'text/plain', 'html' => 'text/plain', 'gz' => 'application/octet-stream'];

	public function __construct(
		IRequest $request,
		private IAppManager $apps,
		private IURLGenerator $urls,
		private IUserSession $session,
		private IFactory $languages,
	) {
		parent::__construct(Application::APP_ID, $request);
	}

	#[NoAdminRequired]
	#[NoCSRFRequired]
	#[FrontpageRoute(verb: 'GET', url: '/')]
	public function index(): TemplateResponse {
		Util::addStyle(Application::APP_ID, 'frame');
		$response = new TemplateResponse(Application::APP_ID, 'main', ['frame' => $this->urls->linkToRoute('buildplans.page.frame')]);
		$csp = new ContentSecurityPolicy();
		$csp->addAllowedFrameDomain("'self'");
		$response->setContentSecurityPolicy($csp);
		return $response;
	}

	/** configurator/index.html, with what it has to know of this server and the policy that says what it may load. */
	#[NoAdminRequired]
	#[NoCSRFRequired]
	#[FrontpageRoute(verb: 'GET', url: '/frame')]
	public function frame(): DataDisplayResponse {
		$user = $this->session->getUser() ?? throw new \RuntimeException('no user');
		$web = $this->apps->getAppWebPath(Application::APP_ID) . '/web/' . $this->version() . '/';
		$host = [
			'uid' => $user->getUID(),
			'dav' => $this->urls->getWebroot() . '/remote.php/dav',
			'data' => str_replace(self::SAMPLE, '', $this->urls->linkToRoute('buildplans.page.data', ['version' => $this->version(), 'path' => self::SAMPLE])),
			'web' => $web,
			'files' => $this->urls->linkToRoute('files.view.index'),
			'share' => self::SHARE,
			'lang' => $this->languages->findLanguage(),
		];
		$attribute = static fn (string $s): string => htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
		$html = (string)file_get_contents($this->folder() . '/configurator/index.html');
		$html = str_replace('{base}', $attribute($web . 'configurator/'), $html);
		$html = str_replace('<head>', '<head><meta name="nextcloud" content="' . $attribute(json_encode($host, JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES)) . '">', $html);
		$response = new DataDisplayResponse($html, Http::STATUS_OK, ['Content-Type' => 'text/html; charset=utf-8']);
		// Everything from this server only; the import map by its hash.
		$csp = new EmptyContentSecurityPolicy();
		$csp->addAllowedScriptDomain("'self'");
		if (preg_match('/<script type="importmap">(.*?)<\/script>/s', $html, $map)) {
			$csp->addAllowedScriptDomain("'sha256-" . base64_encode(hash('sha256', $map[1], true)) . "'");
		}
		$csp->addAllowedStyleDomain("'self'")->allowInlineStyle(true);
		$csp->addAllowedImageDomain("'self'")->addAllowedImageDomain('data:')->addAllowedImageDomain('blob:');
		$csp->addAllowedConnectDomain("'self'")->addAllowedConnectDomain('data:')->addAllowedConnectDomain('blob:');
		$csp->addAllowedFrameAncestorDomain("'self'");
		$response->setContentSecurityPolicy($csp);
		return $response;
	}

	/**
	 * Translations, the catalogue, the prices of the gallery and what the receipt scanner knows of a language: not every web server hands out these kinds of files of an app.
	 * The version is in the address, so the browser may keep them. Nothing of a user.
	 */
	#[NoAdminRequired]
	#[NoCSRFRequired]
	#[FrontpageRoute(verb: 'GET', url: '/data/{version}/{path}', requirements: ['path' => '(configurator/i18n/[A-Za-z0-9/_-]+\.json|catalogue/[a-z_]+\.yaml|gallery/index\.html|configurator/vendor/tesseract/[a-z]+\.traineddata\.gz)'])]
	public function data(string $version, string $path): DataDisplayResponse {
		$folder = realpath($this->folder());
		$file = realpath($folder . '/' . $path);
		$type = self::TYPES[pathinfo($path, PATHINFO_EXTENSION)] ?? null;
		if ($version !== $this->version() || $folder === false || $file === false || $type === null || !str_starts_with($file, $folder . '/')) {
			return new DataDisplayResponse('', Http::STATUS_NOT_FOUND);
		}
		$response = new DataDisplayResponse((string)file_get_contents($file), Http::STATUS_OK, ['Content-Type' => $type . ($type === self::TYPES['gz'] ? '' : '; charset=utf-8')]);
		$response->cacheFor(30 * 24 * 3600, false, true);
		return $response;
	}

	/** The folder has the version in its name: browsers may keep its files for months. */
	private function version(): string {
		return trim((string)file_get_contents($this->apps->getAppPath(Application::APP_ID) . '/web/current'));
	}

	private function folder(): string {
		return $this->apps->getAppPath(Application::APP_ID) . '/web/' . $this->version();
	}
}
