.PHONY: demo demo-test host-demo
demo:
	python3 -m http.server 8001 --bind 127.0.0.1 --directory demo
demo-test:
	node --test demo/tests/*.test.mjs
host-demo:
	python3 -m biorepro demo --engine host --output outputs/demo
